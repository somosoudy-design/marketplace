import { D, type MoneyValue } from './money';

export type DeliveryPayment = 'full' | 'down_payment' | 'none';
type Delivery = { flow: string; status: string; shipping_kind: string | null; tracking_number: string | null };
type Step = {
  flow: string;
  code: string;
  seq: number;
  is_terminal: boolean;
  seller_can_set: boolean;
  requires_payment: string | null;
};
type Snapshot = Delivery & { id: string; order_id: string; store_id: string; carrier_name: string | null; seq: number };
type Item = { id: string; title: string; variant_title: string | null; quantity: number; refunded_qty: number };

// Presentation of _order_payment_level only. The server authorizes the transition.
export function deliveryPayment(order: {
  total_usd: MoneyValue;
  paid_usd: MoneyValue;
  payment_obligations: ReadonlyArray<{ seq: number; status: string }>;
}): DeliveryPayment {
  if (D(order.paid_usd).gte(order.total_usd)) return 'full';
  return order.payment_obligations.some((o) => o.seq === 1 && o.status === 'paid') ? 'down_payment' : 'none';
}

export function deliverySteps<T extends Step>(
  steps: readonly T[],
  delivery: Delivery,
  role: 'admin' | 'seller',
  payment: DeliveryPayment,
) {
  const current = steps.find((s) => s.flow === delivery.flow && s.code === delivery.status);
  const later =
    !current || current.is_terminal || delivery.status === 'cancelled'
      ? []
      : steps
          .filter((s) => s.flow === delivery.flow && s.seq > current.seq && s.code !== 'cancelled')
          .sort((a, b) => a.seq - b.seq);
  const allowed = later.filter((s) => role === 'admin' || s.seller_can_set);
  const options = allowed.filter(
    (s) =>
      !s.requires_payment ||
      payment === 'full' ||
      (s.requires_payment === 'down_payment' && payment === 'down_payment'),
  );
  return {
    current,
    options,
    waiting: allowed.length > 0 && !options.length,
    managed: later.length > 0 && !allowed.length,
  };
}

export const transportStep = (code?: string) =>
  !!code && ['dispatched', 'out_for_delivery', 'in_transit'].includes(code);
export function missingGuide(delivery: Delivery, code: string | undefined, value: string) {
  return (
    code === 'dispatched' &&
    delivery.flow === 'seller_shipping' &&
    delivery.shipping_kind === 'home_delivery' &&
    !value.trim() &&
    !delivery.tracking_number?.trim()
  );
}
export function sameDelivery(a: Snapshot, b: Snapshot) {
  return (
    a.id === b.id &&
    a.order_id === b.order_id &&
    a.seq === b.seq &&
    a.store_id === b.store_id &&
    a.flow === b.flow &&
    a.shipping_kind === b.shipping_kind &&
    a.status === b.status &&
    a.tracking_number === b.tracking_number &&
    a.carrier_name === b.carrier_name
  );
}
export function sameDeliveryItems(prev: readonly Item[], next: readonly Item[]) {
  if (prev.length !== next.length) return false;
  const byId = new Map(next.map((line) => [line.id, line]));
  return prev.every((item) => {
    const n = byId.get(item.id);
    return (
      n &&
      n.title === item.title &&
      n.variant_title === item.variant_title &&
      n.quantity === item.quantity &&
      n.refunded_qty === item.refunded_qty
    );
  });
}

function normalize(s: string) {
  return s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}
export function matchesDelivery(
  row: {
    order_number: string;
    tracking_number: string | null;
    carrier_name: string | null;
    items: ReadonlyArray<{ title: string; variant_title: string | null }>;
  },
  query: string,
) {
  const tokens = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!tokens.length) return !query.trim();
  const terms = [
    row.order_number,
    row.tracking_number,
    row.carrier_name,
    ...row.items.flatMap((i) => [i.title, i.variant_title]),
  ].map((t) => normalize(t ?? ''));
  return tokens.every((token) => terms.some((term) => term.includes(token)));
}
