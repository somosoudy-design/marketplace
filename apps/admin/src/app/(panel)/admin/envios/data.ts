'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { kora, run } from '@/lib/kora';
import type { BoundPanel } from '@/lib/panel-decision';
import { useListQuery } from '@/lib/panel-filters';
import { sameBatch, sameShipments, sameSteps, type Batch, type Shipment } from '@/lib/batch-review';
import type { Step } from '@/components/Fulfillment';

export const refreshShipments = [
  'admin-order',
  'admin-orders',
  'batches',
  'batch-items',
  'active-fulfillments',
  'seller-fulfillments',
  'seller-fulfillment',
  'admin-dashboard',
  'seller-dashboard',
  'fulfillment-steps',
];
const batchFields = 'id,code,step_code,description,carrier,tracking_number,created_at,updated_at,fulfillments(count)';
const fields =
  'id,order_id,seq,flow,status,store_id,cargo_batch_id,eta_max_date,created_at,orders!inner(id,number,status,payment_status,total_usd,paid_usd,payment_obligations(seq,status))';
type Client = BoundPanel['client'];
const match = (term: string) => '%' + term.replace(/[\\%_*]/g, '\\$&') + '%';
function useSearch(size: number) {
  const [page, change] = useState(0);
  const [value, set] = useState('');
  const term = useListQuery(value);
  return {
    size,
    page,
    change,
    value,
    term,
    typing: term !== value.trim(),
    search: (q: string) => {
      change(0);
      set(q);
    },
  };
}
export function useBatches(picking = false) {
  const s = useSearch(picking ? 6 : 24);
  const q = useQuery({
    queryKey: ['batches', picking, s.term, s.page],
    enabled: !s.typing,
    queryFn: async () => {
      let r = kora().client.from('cargo_batches').select(batchFields);
      if (s.term) r = r.ilike('code', match(s.term));
      if (picking) r = r.not('step_code', 'in', '(delivered,cancelled)');
      return run<Batch[]>(
        r
          .order('created_at', { ascending: false })
          .order('id')
          .range(s.page * s.size, (s.page + 1) * s.size),
      );
    },
  });
  return { ...s, q, rows: q.data?.slice(0, s.size) ?? [], more: (q.data?.length ?? 0) > s.size };
}

export function useShipments(picking: boolean) {
  const s = useSearch(24);
  const q = useQuery({
    queryKey: ['active-fulfillments', picking, s.term, s.page],
    enabled: !s.typing,
    queryFn: async () => {
      let r = kora().client.from('fulfillments').select(fields).not('status', 'in', '(delivered,cancelled)');
      if (picking) r = r.eq('flow', 'import_order').is('cargo_batch_id', null);
      if (s.term) r = r.ilike('orders.number', match(s.term));
      return run<Shipment[]>(
        r
          .order('created_at')
          .order('id')
          .range(s.page * s.size, (s.page + 1) * s.size),
      );
    },
  });
  return { ...s, q, rows: q.data?.slice(0, s.size) ?? [], more: (q.data?.length ?? 0) > s.size };
}

// Read the whole group, including closed rows. Compare the exact count with the original list
// and stop if a page is truncated, repeated or changed while the group is being loaded.
export async function group(client: Client, batch: Batch) {
  const rows: Shipment[] = [];
  const count = batch.fulfillments[0]?.count;
  const fail = 'La lista de entregas cambió o está incompleta. Vuelve a abrir el lote.';
  if (count === undefined || !Number.isInteger(count) || count < 0) throw new Error(fail);
  const ids = new Set<string>();
  do {
    const res = await client
      .from('fulfillments')
      .select(fields, { count: 'exact' })
      .eq('cargo_batch_id', batch.id)
      .order('id')
      .range(rows.length, rows.length + 299);
    if (res.error || !res.data || res.count !== count || (!res.data.length && count)) throw new Error(fail);
    const data = res.data as unknown as Shipment[];
    for (const f of data) {
      if (!f.id || ids.has(f.id) || f.cargo_batch_id !== batch.id) throw new Error(fail);
      ids.add(f.id);
      rows.push(f);
    }
    if (rows.length > count) throw new Error(fail);
  } while (rows.length < count);
  return rows;
}
async function selected(client: Client, rows: readonly Shipment[]) {
  const fresh: Shipment[] = [];
  for (let start = 0; start < rows.length; start += 40) {
    const ids = rows.slice(start, start + 40).map((f) => f.id);
    fresh.push(...(await run<Shipment[]>(client.from('fulfillments').select(fields).in('id', ids))));
  }
  return fresh;
}
export async function verify(
  bound: BoundPanel,
  batch: Batch,
  steps: readonly Step[],
  rows: readonly Shipment[],
  action: 'advance' | 'assign',
) {
  const [current, config, data] = await Promise.all([
    run<Batch | null>(bound.client.from('cargo_batches').select(batchFields).eq('id', batch.id).maybeSingle()),
    bound.api.orders.steps(),
    action === 'advance' ? group(bound.client, batch) : selected(bound.client, rows),
  ]);
  return sameBatch(batch, current) && sameSteps(steps, config) && sameShipments(rows, data);
}
