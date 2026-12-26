import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from './labels';
import { D, roundMoney, type MoneyValue } from './money';

/** Display balance only. refund_item and _cancel_fulfillment already reduce
 * total_usd. paid_usd is net of payouts made back to the buyer. */
export function orderBalanceUsd(order: { total_usd: MoneyValue; paid_usd: MoneyValue }) {
  const balance = roundMoney(D(order.total_usd).minus(order.paid_usd));
  return balance.isPositive() ? balance.toNumber() : 0;
}

type Obligation = {
  amount_usd: MoneyValue;
  paid_usd: MoneyValue;
  waived_usd: MoneyValue;
  status: string;
  seq: number;
};

/** Schedule amounts are the original ones, unlike the total on an order. */
export function obligationBalanceUsd(row: Obligation) {
  if (row.status === 'cancelled' || row.status === 'paid') return 0;
  const balance = roundMoney(D(row.amount_usd).minus(row.paid_usd).minus(row.waived_usd));
  return balance.isPositive() ? balance.toNumber() : 0;
}

export function nextBuyerPayment<T extends Obligation>(order: {
  status: string;
  payment_status: string;
  total_usd: MoneyValue;
  paid_usd: MoneyValue;
  payment_obligations: readonly T[];
}) {
  const balance = orderBalanceUsd(order);
  if (!balance || order.status === 'cancelled' || !['unpaid', 'partially_paid'].includes(order.payment_status)) return;
  const row = [...order.payment_obligations]
    .sort((a, b) => a.seq - b.seq)
    .find((p) => ['pending', 'partially_paid'].includes(p.status) && obligationBalanceUsd(p) > 0);
  return row && obligationBalanceUsd(row) <= balance ? row : undefined;
}

/** The amount submitted to the provider can differ from the confirmed deposit. */
export function paymentRecordAmount(payment: {
  status: string;
  amount: string | number;
  amount_received?: string | number | null;
}) {
  const received = payment.amount_received;
  const confirmed = ['confirmed', 'refunded'].includes(payment.status) && received != null;
  return { amount: confirmed ? received : payment.amount, adjusted: confirmed && !D(received).equals(payment.amount) };
}

export function paymentLink(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

type BuyerOrder = {
  number: string;
  status: string;
  payment_status: string;
  order_items: ReadonlyArray<{ title: string; quantity: number }>;
  payments?: ReadonlyArray<{ status: string }>;
};

function plain(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Local to the signed-in buyer. No private order numbers or searches enter a URL. */
export function matchesBuyerOrder(order: BuyerOrder, input: string) {
  const query = plain(input);
  if (!query) return !input.trim();
  if (plain(order.number).replace(/ /g, '').includes(query.replace(/ /g, ''))) return true;
  const words = plain(order.number + ' ' + order.order_items.map((i) => i.title).join(' '));
  return query.split(' ').every((word) => words.includes(word));
}

export function buyerOrderSummary(order: BuyerOrder) {
  const review = order.payments?.some((p) => p.status === 'pending_verification' || p.status === 'processing') ?? false;
  const cancelled = order.status === 'cancelled';
  const payment = review
    ? 'Pago en revisión'
    : cancelled && order.payment_status === 'unpaid'
      ? null
      : (PAYMENT_STATUS_LABEL[order.payment_status] ?? 'Pago por confirmar');
  const count = order.order_items.reduce((sum, row) => sum + row.quantity, 0);
  const units = count === 1 ? '1 unidad' : count + ' unidades';
  const titles = order.order_items.map((i) => i.title.trim()).filter(Boolean);
  const preview = titles.length > 1 ? titles[0] + ' y ' + (titles.length - 1) + ' más' : titles[0];
  const status = ORDER_STATUS_LABEL[order.status] ?? 'Estado por confirmar';
  return { review, cancelled, payment, status, units, preview };
}
