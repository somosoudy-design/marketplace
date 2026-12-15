import 'server-only';
import type { CatalogMetadata, ProductCard } from '@kora/api';
import { publicApi, publicCatalogMetadata } from './server';
import { DISCOVERY_BATCH, DISCOVERY_WINDOW, discoveryWindow, prioritizeDiscovery } from './discovery';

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
  const categoryCandidates = start === 0 ? products.slice(0, DISCOVERY_BATCH) : [];
  const requested = new Set([
    ...products.filter(product => product.availability === 'available').map(product => product.id),
    ...categoryCandidates.map(product => product.id),
  ]);
  const metadata = await publicCatalogMetadata([...requested]);
  return {
    ranked, metadata, requested,
    categoryIds: start === 0 ? [...new Set(products.filter(p =>
      !p.is_demo && p.moderation_status === 'published' && p.store_status === 'active'
    ).map(p => p.category_id))] : undefined,
    windowIds: prioritizeDiscovery(products, metadata).slice(start, start + DISCOVERY_WINDOW).map(product => product.id),
    categoryProducts: categoryCandidates.filter(product => metadata[product.id]),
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
  const products = rows.filter(p => p.moderation_status === 'published' && p.store_status === 'active' && available[p.id]);
  // Never serialize the rest of the ranked window to the client.
  const metadata = Object.fromEntries(products.map(p => [p.id, available[p.id]!]));
  return {
    products,
    metadata,
    windowIds,
    next: offset + DISCOVERY_BATCH,
    hasMore: within + DISCOVERY_BATCH < windowIds.length || windowIds.length === DISCOVERY_WINDOW,
    categoryProducts: offset === 0 ? plan?.categoryProducts : undefined,
    categoryIds: offset === 0 ? plan?.categoryIds : undefined,
  };
}
