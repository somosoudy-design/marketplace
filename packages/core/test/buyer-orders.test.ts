import { it, expect } from 'vitest';
import { buyerOrderSummary, matchesBuyerOrder } from '../src/buyer-orders';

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
