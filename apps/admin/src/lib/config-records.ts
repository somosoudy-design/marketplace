'use client';
import { db, run } from './kora';
import type { BoundPanel } from './panel-decision';

export type RecordData = Record<string, unknown>;
export type TableScope = {
  table: string;
  idKey: string;
  select: string;
  order: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each table exposes a different filter builder
  filter?: (query: any) => any;
};
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canonical(v)]),
    );
  return value;
}
export function sameConfig(a: unknown, b: unknown) {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}
export async function configList<T extends RecordData>(
  { table, idKey, select, order, filter }: TableScope,
  signal: AbortSignal,
  client?: BoundPanel['client'],
) {
  const all: T[] = [];
  const seen = new Set<unknown>();
  let total: number | null = null;
  const refresh = () => new Error('Los datos cambiaron mientras se cargaban. Vuelve a consultar la lista.');
  do {
    let q = db(table, client).select(select, { count: 'exact' });
    if (filter) q = filter(q);
    q = q.order(order);
    if (order !== idKey) q = q.order(idKey);
    const res = await q.range(all.length, all.length + 199).abortSignal(signal);
    const data = await run<T[]>(Promise.resolve(res));
    if (res.count == null || (total !== null && total !== res.count)) throw refresh();
    total = Number(res.count);
    if (!data.length && all.length < total) throw refresh();
    for (const row of data) {
      if (row[idKey] == null || seen.has(row[idKey])) throw refresh();
      seen.add(row[idKey]);
      all.push(row);
    }
  } while (all.length < total);
  return all;
}

export type RecordChange = Pick<TableScope, 'table' | 'idKey' | 'select' | 'filter'> & {
  row: RecordData | null;
  values: RecordData;
};
// Only non-personal keys are used in URL filters. Payment instructions, notes,
// account details and text fields are compared in memory only.
const comparable = [
  'store_id',
  'category_id',
  'method_id',
  'zone_id',
  'carrier_id',
  'active',
  'enabled',
  'is_demo',
  'updated_at',
  'integration_status',
  'fee_pct',
  'fee_fixed_usd',
  'min_usd',
  'max_usd',
  'price_basis',
  'basis_adjust_pct',
  'quote_ttl_minutes',
  'requires_reference',
  'requires_proof',
  'base_usd',
  'per_kg_usd',
  'free_over_usd',
  'max_weight_kg',
  'min_days',
  'max_days',
  'rate_pct',
  'down_payment_pct',
  'installments',
  'interval_days',
  'surcharge_pct',
  'min_order_usd',
  'sort',
  'availability',
  'origin',
  'kind',
  'region_code',
] as const;
export async function stillCurrent(bound: BoundPanel, { table, idKey, select, filter, row, values }: RecordChange) {
  let q = db(table, bound.client).select(select);
  if (filter) q = filter(q);
  if (!row) {
    // A duplicate code is never a second successful creation.
    if (values.code && ['shipping_methods', 'carriers', 'shipping_zones', 'installment_plans'].includes(table)) {
      return !(await run<RecordData[]>(q.eq('code', values.code).limit(1))).length;
    }
    return true;
  }
  if (row[idKey] == null) return false;
  const found = await run<RecordData | null>(q.eq(idKey, row[idKey]).maybeSingle());
  return !!found && sameConfig(row, found);
}
export async function applyRecord(bound: BoundPanel, { table, idKey, filter, row, values }: RecordChange) {
  const api = db(table, bound.client);
  let query;
  if (row) {
    query = api.update(values).eq(idKey, row[idKey]);
    if (filter) query = filter(query);
    for (const field of comparable) {
      if (!(field in row) || field === idKey) continue;
      const previous = row[field];
      query = previous === null ? query.is(field, null) : query.eq(field, previous);
    }
  } else query = api.insert(values);
  const saved = await run<RecordData | null>(query.select(idKey).maybeSingle());
  if (!saved || saved[idKey] == null || (row && saved[idKey] !== row[idKey]))
    throw new Error('No se pudo comprobar el cambio.');
}
