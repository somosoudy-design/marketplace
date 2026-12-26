import { deliveryPayment } from '@kora/core';
import type { Step } from '@/components/Fulfillment';

export type Batch = {
  id: string;
  code: string;
  step_code: string;
  description: string | null;
  carrier: string | null;
  tracking_number: string | null;
  created_at: string;
  updated_at: string;
  fulfillments: { count: number }[];
};
export type Shipment = {
  id: string;
  seq: number;
  order_id: string;
  flow: string;
  status: string;
  store_id: string;
  cargo_batch_id: string | null;
  eta_max_date: string | null;
  created_at: string;
  orders: {
    id: string;
    number: string;
    status: string;
    payment_status: string;
    total_usd: number | string;
    paid_usd: number | string;
    payment_obligations: { seq: number; status: string }[];
  } | null;
};

export function laterSteps(steps: readonly Step[], from: string) {
  const current = steps.find((s) => s.flow === 'import_order' && s.code === from);
  return !current || current.is_terminal
    ? []
    : steps
        .filter((s) => s.flow === 'import_order' && s.seq > current.seq && !s.is_terminal && s.code !== 'cancelled')
        .sort((a, b) => a.seq - b.seq);
}
export function availableBatch(batch: Batch, steps: readonly Step[]) {
  return steps.some(
    (s) => s.flow === 'import_order' && s.code === batch.step_code && !s.is_terminal && s.code !== 'cancelled',
  );
}
function active(f: Shipment) {
  return f.orders && f.order_id === f.orders.id && ['placed', 'in_progress'].includes(f.orders.status);
}
export function assignable(f: Shipment, steps: readonly Step[]) {
  return (
    f.flow === 'import_order' &&
    f.cargo_batch_id === null &&
    Boolean(active(f)) &&
    steps.some((s) => s.flow === f.flow && s.code === f.status && !s.is_terminal && s.code !== 'cancelled')
  );
}

export function outcome(f: Shipment, steps: readonly Step[], target: Step) {
  const current = steps.find((s) => s.flow === f.flow && s.code === f.status);
  if (!current || f.flow !== 'import_order' || target.flow !== f.flow || target.is_terminal) return 'unknown';
  if (current.is_terminal || current.seq >= target.seq) return 'same';
  const o = f.orders;
  if (
    !o ||
    !active(f) ||
    !Array.isArray(o.payment_obligations) ||
    [o.paid_usd, o.total_usd].some(
      (v) => v == null || !String(v).trim() || !Number.isFinite(Number(v)) || Number(v) < 0,
    )
  )
    return 'unknown';
  const paid = deliveryPayment(o);
  if (
    !target.requires_payment ||
    paid === 'full' ||
    (target.requires_payment === 'down_payment' && paid === 'down_payment')
  )
    return 'advance';
  if (!['full', 'down_payment'].includes(target.requires_payment)) return 'unknown';
  return 'wait';
}

export function sameBatch(a: Batch, b: Batch | null) {
  return (
    !!b &&
    a.id === b.id &&
    a.step_code === b.step_code &&
    a.code === b.code &&
    a.updated_at === b.updated_at &&
    a.fulfillments[0]?.count === b.fulfillments[0]?.count
  );
}
export function sameShipments(before: readonly Shipment[], after: readonly Shipment[]) {
  if (!before.length || before.length !== after.length) return false;
  const existing = new Map(after.map((f) => [f.id, f]));
  if (existing.size !== before.length) return false;
  return before.every((f) => {
    const g = existing.get(f.id);
    if (!g) return false;
    existing.delete(f.id);
    const a = f.orders,
      b = g.orders;
    return (
      f.order_id === g.order_id &&
      f.store_id === g.store_id &&
      f.seq === g.seq &&
      f.status === g.status &&
      f.flow === g.flow &&
      f.cargo_batch_id === g.cargo_batch_id &&
      !!a &&
      !!b &&
      a.id === b.id &&
      a.number === b.number &&
      a.status === b.status &&
      a.payment_status === b.payment_status &&
      a.paid_usd === b.paid_usd &&
      a.total_usd === b.total_usd &&
      deliveryPayment(a) === deliveryPayment(b)
    );
  });
}
export function sameSteps(before: readonly Step[], after: readonly Step[]) {
  function snapshot(steps: readonly Step[]) {
    return steps
      .filter((s) => s.flow === 'import_order')
      .map((s) => [s.seq, s.code, s.is_terminal, s.label, s.requires_payment, s.notify_buyer, s.buyer_label])
      .sort((a, b) => Number(a[0]) - Number(b[0]));
  }
  return JSON.stringify(snapshot(before)) === JSON.stringify(snapshot(after));
}
