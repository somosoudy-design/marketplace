import 'server-only';
import type { ProductCard } from '@kora/api';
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
  const metadata = await publicCatalogMetadata([
    ...products.filter(product => product.availability === 'available').map(product => product.id),
    ...categoryCandidates.map(product => product.id),
  ]);
  return {
    windowIds: prioritizeDiscovery(products, metadata).slice(start, start + DISCOVERY_WINDOW).map(product => product.id),
    categoryProducts: categoryCandidates.filter(product => metadata[product.id]),
  };
}

export async function readDiscovery(seed: string, offset: number, savedWindow?: string[]) {
  const catalog = publicApi().catalog;
  const within = offset % DISCOVERY_WINDOW;
  // Only identifiers cross requests, never cached prices, stock or visibility.
  // A window is read once per visit; changes in ranking cannot reshuffle its next pages.
  const { windowIds, categoryProducts } = savedWindow
    ? { windowIds: savedWindow, categoryProducts: undefined }
    : await planDiscovery(catalog, seed, offset - within);
  const selectedIds = windowIds.slice(within,within + DISCOVERY_BATCH);
  const rows = selectedIds.length ? await catalog.cardsByIds(selectedIds) : [];
  const products = rows.filter(p=>p.moderation_status==='published' && p.store_status==='active');
  const metadata = await publicCatalogMetadata(products.map(p=>p.id));
  return {
    products: products.filter(p => metadata[p.id]),
    metadata,
    windowIds,
    next: offset + DISCOVERY_BATCH,
    hasMore: within + DISCOVERY_BATCH < windowIds.length || windowIds.length === DISCOVERY_WINDOW,
    categoryProducts: offset === 0 ? categoryProducts : undefined,
  };
}
