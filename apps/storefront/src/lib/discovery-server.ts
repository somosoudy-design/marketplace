import 'server-only';
import { canFeature, type CatalogMetadata, type ProductCard, type StoreSummary } from '@kora/api';
import { publicApi, publicCatalogMetadata } from './server';
import { DISCOVERY_BATCH, DISCOVERY_WINDOW, discoveryWindow, prioritizeDiscovery } from './discovery';

export const featuredTabletId = 'b1b4a794-c740-47e9-ae57-1c1e3089b80d';
const artwork = new Set([featuredTabletId, '0f11e656-1043-4839-81eb-68b57da15666']); // Tablet and Monstera.

// Use the same public rows for navigation even when the promotions service
// fails. Pick eligible images independently of the random order of the feed.
function navigation(products: ProductCard[]) {
  const shops = new Map<string, Pick<StoreSummary, 'id' | 'name' | 'slug' | 'kind' | 'logo_path' | 'tagline'>>();
  const photos = new Map<string, ProductCard>();
  const ids = new Set<string>();
  for (const item of products) {
    if (item.is_demo !== false || item.moderation_status !== 'published' || item.store_status !== 'active') continue;
    ids.add(item.category_id);
    if (item.store_id && item.store_slug && item.store_name && !shops.has(item.store_id)) {
      shops.set(item.store_id, {
        id: item.store_id, name: item.store_name, slug: item.store_slug, kind: item.store_kind,
        logo_path: null, tagline: null,
      });
    }
    if (!item.image_path || item.image_path.startsWith('demo/') || !canFeature(item)) continue;
    const current = photos.get(item.category_id);
    if (!current || (artwork.has(item.id) && !artwork.has(current.id)) ||
        (artwork.has(item.id) === artwork.has(current.id) && (item.popularity > current.popularity ||
          (item.popularity === current.popularity && item.id < current.id)))) photos.set(item.category_id, item);
  }
  return { categoryIds: [...ids], categoryProducts: [...photos.values()], stores: [...shops.values()] };
}

async function planDiscovery(catalog: ReturnType<typeof publicApi>['catalog'], seed: string, start: number) {
  const ranked = new Map<string, ProductCard>();
  // The search RPC caps each read at 60. Keep the original ranked windows and seed, then
  // partition their combined order before cutting any display or continuation window.
  for (let offset = 0; ; offset += DISCOVERY_WINDOW) {
    const rows = await catalog.search({ sort: 'popular', limit: DISCOVERY_WINDOW, offset });
    for (const row of discoveryWindow(rows, seed)) {
      if (!ranked.has(row.id)) ranked.set(row.id, row);
    }
    if (rows.length < DISCOVERY_WINDOW) break;
  }
  const products = [...ranked.values()];
  const links = start === 0 ? navigation(products) : undefined;
  const firstBatch = links ? products.slice(0, DISCOVERY_BATCH) : [];
  const requested = new Set([
    ...products.filter(product => product.availability === 'available').map(product => product.id),
    ...firstBatch.map(product => product.id),
  ]);
  // Add images only if they fit the last metadata batch. Never issue a new read just for decoration.
  const room = Math.ceil(requested.size / 100) * 100;
  for (const card of links?.categoryProducts ?? []) {
    if (requested.size >= room) break;
    requested.add(card.id);
  }
  const metadata = await publicCatalogMetadata([...requested]);
  return {
    ranked, metadata, requested,
    navigation: links ? { ...links, categoryProducts: links.categoryProducts.filter(p => metadata[p.id]) } : undefined,
    windowIds: prioritizeDiscovery(products, metadata).slice(start, start + DISCOVERY_WINDOW).map(product => product.id),
  };
}

export async function readDiscovery(seed: string, offset: number, savedWindow?: string[]) {
  const catalog = publicApi().catalog;
  const within = offset % DISCOVERY_WINDOW;
  // Only identifiers cross requests, never cached prices, stock or visibility.
  // A window is read once per visit; changes in ranking cannot reshuffle its next pages.
  const plan = savedWindow ? null : await planDiscovery(catalog, seed, offset - within);
  const windowIds = savedWindow ?? plan!.windowIds;
  const selectedIds = windowIds.slice(within, within + DISCOVERY_BATCH);
  // The first page already has both the public cards and their reviewed options.
  // Do not re-read a missing record that the visibility check just suppressed.
  const missing = selectedIds.filter(id => !plan?.requested.has(id));
  const [rows, extra] = await Promise.all([
    plan ? selectedIds.map(id => plan.ranked.get(id)!) : selectedIds.length ? catalog.cardsByIds(selectedIds) : [],
    missing.length ? publicCatalogMetadata(missing) : {},
  ]);
  const available: Record<string, CatalogMetadata> = { ...plan?.metadata, ...extra };
  const products = rows.filter(p => !p.is_demo && p.moderation_status === 'published' && p.store_status === 'active' && available[p.id]);
  // Never serialize the rest of the ranked window to the client.
  const metadata = Object.fromEntries(products.map(p => [p.id, available[p.id]!]));
  return {
    products,
    metadata,
    windowIds,
    next: offset + DISCOVERY_BATCH,
    hasMore: within + DISCOVERY_BATCH < windowIds.length || windowIds.length === DISCOVERY_WINDOW,
    ...(offset === 0 ? plan?.navigation : undefined),
  };
}
