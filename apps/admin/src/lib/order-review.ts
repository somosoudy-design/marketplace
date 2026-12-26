import { D, roundMoney } from '@kora/core';

// Match the existing UTC cutoff of the installment queue. A YYYY-MM-DD value
// is due throughout that day. Never compare its UTC midnight to the current hour.
export const orderDay = (d: Date = new Date()) => d.toISOString().slice(0, 10);
export function overdue(status: string, date: string, today: string) {
  return ['pending', 'partially_paid'].includes(status) && !!date && date < today;
}

export function reviewedUnits(text: string, max: number) {
  if (!/^[1-9]\d*$/.test(text.trim())) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) && value <= max ? value : null;
}

export type RefundLeg = { id: number; amount_usd: string | number; account: string };
export function refundBalance(entries: RefundLeg[], count: number | null) {
  if (
    count === null ||
    count !== entries.length ||
    new Set(entries.map((l) => l.id)).size !== count ||
    entries.some(
      (l) =>
        l.account !== 'buyer_refund_payable' ||
        !Number.isSafeInteger(l.id) ||
        l.amount_usd == null ||
        !/^-?\d+(?:\.\d{1,2})?$/.test(String(l.amount_usd)),
    )
  )
    return null;
  const amount = roundMoney(entries.reduce((v, l) => v.minus(l.amount_usd), D(0)));
  if (!Number.isSafeInteger(amount.times(100).toNumber()) || amount.lte(0)) return null;
  return { amount: amount.toNumber(), count, last: entries.at(-1)!.id };
}

export type ReviewOrder = {
  id: string;
  number: string;
  updated_at: string;
  status: string;
  payment_status: string;
  total_usd: string | number;
  paid_usd: string | number;
  refunded_usd: string | number;
  buyer_id: string;
};
export type ReviewItem = {
  id: string;
  store_id: string;
  variant_id: string;
  title: string;
  variant_title: string | null;
  quantity: number;
  refunded_qty: number;
  unit_price_usd: string | number;
};
export function sameOrder(prev: ReviewOrder, next: ReviewOrder | null) {
  return (
    !!next &&
    !!prev.updated_at &&
    prev.updated_at === next.updated_at &&
    prev.id === next.id &&
    prev.number === next.number &&
    prev.buyer_id === next.buyer_id &&
    prev.status === next.status &&
    prev.payment_status === next.payment_status &&
    D(prev.total_usd).eq(next.total_usd) &&
    D(prev.paid_usd).eq(next.paid_usd) &&
    D(prev.refunded_usd).eq(next.refunded_usd)
  );
}
export function sameItem(prev: ReviewItem, next: ReviewItem | null) {
  return (
    !!next &&
    !!prev.variant_id &&
    prev.variant_id === next.variant_id &&
    prev.id === next.id &&
    prev.store_id === next.store_id &&
    prev.quantity === next.quantity &&
    prev.refunded_qty === next.refunded_qty &&
    prev.title === next.title &&
    prev.variant_title === next.variant_title &&
    D(prev.unit_price_usd).eq(next.unit_price_usd)
  );
}
