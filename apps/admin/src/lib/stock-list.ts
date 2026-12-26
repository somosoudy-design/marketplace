'use client';
import { koraForActor, run } from './kora';

export type StockRow = {
  id: string;
  updated_at: string;
  sku: string | null;
  title: string | null;
  price_usd: number;
  stock: number;
  active: boolean;
  products: { id: string; title: string; store_id: string };
};
export const perStockPage = 25;
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{N}\p{L}]+/gu, '');
export function matchesStock(row: StockRow, search: string) {
  const index = normalize([row.products.title, row.title, row.sku].filter(Boolean).join(' '));
  return search
    .trim()
    .split(/\s+/)
    .every((word) => index.includes(normalize(word)));
}

/** Normal browsing reads one page. Only a free search builds a shared, short-lived
 * index for that store and tab. There is no cross-table OR in the existing API. */
export async function stockList({
  actorId,
  storeId,
  low,
  page,
  signal,
}: {
  actorId: string;
  storeId?: string;
  low: boolean;
  page: number | null;
  signal: AbortSignal;
}) {
  const actor = await koraForActor(actorId);
  const rows: StockRow[] = [];
  const ids = new Set<string>();
  let total: number | null = null;
  const begin = (page ?? 0) * perStockPage;
  const size = page == null ? 200 : perStockPage;
  const stale = () => new Error('El inventario cambió. Actualiza la lista para ver las cantidades actuales.');
  do {
    const from = begin + rows.length;
    let q = actor.client
      .from('product_variants')
      .select('id, updated_at, sku, title, price_usd, stock, active, products!inner(id, title, store_id)', {
        count: 'exact',
      })
      .not('stock', 'is', null);
    if (storeId) q = q.eq('products.store_id', storeId);
    if (low) q = q.lte('stock', 3);
    const response = await q
      .order('stock')
      .order('id')
      .range(from, begin + size * (Math.floor(rows.length / size) + 1) - 1)
      .abortSignal(signal);
    const batch = await run<StockRow[]>(Promise.resolve(response));
    if (response.count == null || (total !== null && total !== response.count)) throw stale();
    total = response.count;
    for (const v of batch) {
      if (ids.has(v.id) || !v.products || (storeId && storeId !== v.products.store_id) || v.stock == null)
        throw stale();
      ids.add(v.id);
      rows.push(v);
    }
    await actor.assertCurrent();
    if (!batch.length && from < total) throw stale();
  } while (begin + rows.length < total && (page == null || rows.length < size));
  return { rows, total };
}
