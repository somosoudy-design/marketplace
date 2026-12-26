import { expect, it } from 'vitest';
import {
  deliveryPayment,
  deliverySteps,
  matchesDelivery,
  sameDelivery,
  sameDeliveryItems,
  missingGuide,
  transportStep,
} from '../src/delivery-review';
const delivery = {
  flow: 'seller_shipping',
  status: 'received',
  shipping_kind: 'home_delivery',
  tracking_number: null,
  carrier_name: null,
  store_id: 's',
  order_id: 'p',
  id: 'e',
  seq: 1,
};
const step = {
  flow: delivery.flow,
  seq: 1,
  code: 'received',
  requires_payment: null as string | null,
  seller_can_set: false,
  is_terminal: false,
};
const steps = [
  step,
  { ...step, code: 'preparing', seq: 2, requires_payment: 'down_payment', seller_can_set: true },
  { ...step, code: 'dispatched', seq: 3, requires_payment: 'full', seller_can_set: true },
  { ...step, code: 'closed', seq: 4, is_terminal: true, requires_payment: 'full' },
  { ...step, code: 'cancelled', seq: 99, is_terminal: true },
];
it('matches the confirmed first installment, not any partial deposit', () => {
  const order = { paid_usd: 1, total_usd: 2, payment_obligations: [{ seq: 2, status: 'paid' }] };
  expect(deliveryPayment(order)).toBe('none');
  expect(deliveryPayment({ ...order, payment_obligations: [{ seq: 1, status: 'paid' }] })).toBe('down_payment');
  expect(deliveryPayment({ ...order, paid_usd: '2.00' })).toBe('full');
});
it('hides unavailable actions from buyers and sellers, including cancellation', () => {
  const codes = (role: 'seller' | 'admin', p: 'none' | 'full' | 'down_payment') =>
    deliverySteps([...steps].reverse(), delivery, role, p).options.map((s) => s.code);
  expect(codes('seller', 'none')).toEqual([]);
  expect(codes('admin', 'none')).toEqual([]);
  expect(codes('seller', 'down_payment')).toEqual(['preparing']);
  expect(codes('seller', 'full')).toEqual(['preparing', 'dispatched']);
  expect(codes('admin', 'full')).toEqual(['preparing', 'dispatched', 'closed']);
  for (const status of ['cancelled', 'unknown', 'closed'])
    expect(deliverySteps(steps, { ...delivery, status }, 'admin', 'full').options).toEqual([]);
  expect(deliverySteps(steps, { ...delivery, status: 'dispatched' }, 'seller', 'full').managed).toBe(true);
});
it('requires tracking only for applicable dispatch and does not erase an existing guide', () => {
  expect(missingGuide(delivery, 'dispatched', '   ')).toBe(true);
  expect(missingGuide({ ...delivery, tracking_number: 'A' }, 'dispatched', '')).toBe(false);
  expect(missingGuide({ ...delivery, shipping_kind: 'store_pickup' }, 'dispatched', '')).toBe(false);
  expect(missingGuide(delivery, 'confirmed', '')).toBe(false);
  expect(transportStep('preparing')).toBe(false);
  expect(transportStep('dispatched')).toBe(true);
});
it('never treats a new refund, tracking number, step or store as the reviewed snapshot', () => {
  const item = { id: 'a', quantity: 2, refunded_qty: 0, title: 'Cargador', variant_title: 'Azul' };
  expect(sameDelivery(delivery, { ...delivery })).toBe(true);
  for (const delta of [
    { store_id: 's2' },
    { tracking_number: 'b' },
    { status: 'confirmed' },
    { flow: 'local_stock' },
    { carrier_name: 'C' },
  ])
    expect(sameDelivery(delivery, { ...delivery, ...delta })).toBe(false);
  expect(sameDeliveryItems([item], [{ ...item }])).toBe(true);
  expect(sameDeliveryItems([item], [{ ...item, refunded_qty: 1 }])).toBe(false);
  expect(sameDeliveryItems([item], [])).toBe(false);
});
it('finds an order using product, variant, guide or number', () => {
  const row = {
    order_number: 'PX-100',
    tracking_number: 'AB-234',
    carrier_name: 'MRW',
    items: [{ title: 'Lámpara de lectura', variant_title: 'Marrón' }],
  };
  for (const q of ['PX100', 'lampara marron', ' AB234 ', 'MRW', '']) expect(matchesDelivery(row, q)).toBe(true);
  expect(matchesDelivery(row, 'MRW rojo')).toBe(false);
});
