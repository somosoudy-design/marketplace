import { it, expect } from 'vitest';
import {
  buyerOrderSummary,
  matchesBuyerOrder,
  nextBuyerPayment,
  orderBalanceUsd,
  obligationBalanceUsd,
  paymentRecordAmount,
  paymentLink,
} from '../src/buyer-orders';

const order = {
  number: 'MY-1002',
  status: 'placed',
  payment_status: 'unpaid',
  order_items: [
    { title: 'Audífonos con estuche', quantity: 3 },
    { title: 'Cable USB-C', quantity: 1 },
  ],
};
it('finds a purchase by number and any product including accents and alternate hyphens', () => {
  for (const q of ['my1002', '#MY-1002', ' 1002 ', 'audifonos', 'USB‑C', 'ESTUCHE Audífonos', ''])
    expect(matchesBuyerOrder(order, q)).toBe(true);
  for (const q of ['otro', 'Cable USB mini', '#']) expect(matchesBuyerOrder(order, q)).toBe(false);
});
it('counts units and includes payments being checked without confirming collection', () => {
  expect(buyerOrderSummary(order)).toMatchObject({
    units: '4 unidades',
    preview: 'Audífonos con estuche y 1 más',
    payment: 'Pendiente de pago',
  });
  for (const status of ['processing', 'pending_verification']) {
    expect(buyerOrderSummary({ ...order, payments: [{ status }] })).toMatchObject({
      review: true,
      payment: 'Pago en revisión',
    });
  }
  expect(buyerOrderSummary({ ...order, status: 'cancelled' }).payment).toBeNull();
  expect(buyerOrderSummary({ ...order, status: 'cancelled', payment_status: 'refund_due' }).payment).toBe(
    'Reembolso pendiente',
  );
  expect(buyerOrderSummary({ ...order, order_items: [{ title: 'Lámpara', quantity: 1 }] }).units).toBe('1 unidad');
});

it('uses the current order total and does not deduct refunds twice', () => {
  const returned = { total_usd: '80.00', refunded_usd: 20, paid_usd: '30.00' };
  expect(orderBalanceUsd(returned)).toBe(50);
  expect(orderBalanceUsd({ ...returned, paid_usd: 100 })).toBe(0);
  expect(orderBalanceUsd({ ...returned, paid_usd: '80.00' })).toBe(0);
  expect(orderBalanceUsd({ total_usd: 0, paid_usd: 20 })).toBe(0);
  expect(orderBalanceUsd({ total_usd: 0.3, paid_usd: 0.2 })).toBe(0.1);
});

const partial = { seq: 1, status: 'partially_paid', amount_usd: '100', paid_usd: '30', waived_usd: '20' };
const pendingOrder = {
  ...order,
  payment_status: 'partially_paid',
  total_usd: '80',
  paid_usd: '30',
  payment_obligations: [partial],
};
it('shows the actual remainder per installment, independently of the order total', () => {
  expect(obligationBalanceUsd(partial)).toBe(50);
  expect(obligationBalanceUsd({ ...partial, amount_usd: '0.30', paid_usd: '0.1', waived_usd: '0.11' })).toBe(0.09);
  expect(obligationBalanceUsd({ ...partial, status: 'paid' })).toBe(0);
  expect(obligationBalanceUsd({ ...partial, status: 'cancelled' })).toBe(0);
  expect(obligationBalanceUsd({ ...partial, waived_usd: 72 })).toBe(0);
  expect(nextBuyerPayment({ ...pendingOrder, payment_obligations: [{ ...partial, seq: 2 }, partial] })).toBe(partial);
});
it('keeps payment actions off closed, fully covered or contradictory orders', () => {
  for (const payment_status of ['refunded', 'refund_due', 'paid', 'unknown'])
    expect(nextBuyerPayment({ ...pendingOrder, payment_status })).toBeUndefined();
  expect(nextBuyerPayment({ ...pendingOrder, status: 'cancelled' })).toBeUndefined();
  expect(nextBuyerPayment({ ...pendingOrder, paid_usd: '80' })).toBeUndefined();
  expect(nextBuyerPayment({ ...pendingOrder, total_usd: '79.99' })).toBeUndefined();
  expect(
    nextBuyerPayment({ ...pendingOrder, payment_obligations: [{ ...partial, waived_usd: '70' }] }),
  ).toBeUndefined();
});
it('distinguishes a confirmed deposit from a report awaiting review', () => {
  const sample = { amount: '100', amount_received: 30, status: 'confirmed' };
  expect(paymentRecordAmount(sample)).toEqual({ amount: 30, adjusted: true });
  expect(paymentRecordAmount({ ...sample, status: 'pending_verification' })).toEqual({
    amount: '100',
    adjusted: false,
  });
  expect(paymentRecordAmount({ ...sample, amount_received: '100.00' })).toEqual({ amount: '100.00', adjusted: false });
  expect(paymentRecordAmount({ ...sample, amount_received: null })).toEqual({ amount: '100', adjusted: false });
});
it('only resumes online payments through a complete HTTPS link', () => {
  expect(paymentLink('https://example.com/checkout?session=sample')).toBe(
    'https://example.com/checkout?session=sample',
  );
  for (const v of [null, '', '/local', 'http://example.com', 'custom:example', 'https://name@example.com'])
    expect(paymentLink(v)).toBe(null);
});
