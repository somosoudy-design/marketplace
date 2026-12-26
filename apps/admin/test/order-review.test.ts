import { describe, it, expect } from 'vitest';
import { orderDay, overdue, reviewedUnits, refundBalance, sameItem, sameOrder } from '../src/lib/order-review';

describe('cuotas en el mismo día de corte que la lista', () => {
  it('no marca vencida una cuota de hoy al empezar el día', () => {
    const day = orderDay(new Date('2026-12-26T23:59:00Z'));
    expect(day).toBe('2026-12-26');
    for (const status of ['pending', 'partially_paid']) {
      expect(overdue(status, day, day)).toBe(false);
      expect(overdue(status, '2026-12-25', day)).toBe(true);
    }
    for (const status of ['cancelled', 'paid']) expect(overdue(status, '2026-12-25', day)).toBe(false);
  });
});
describe('comprobaciones antes de registrar una devolución', () => {
  it.each(['0', '-1', '+1', '1.5', '1.0', '1,5', '1e0', '1 2', '', '01', '3'])(
    'no permite cantidades incorrectas %s',
    (v) => expect(reviewedUnits(v, 2)).toBeNull(),
  );
  it('admite el máximo restante', () => expect(reviewedUnits('2', 2)).toBe(2));
  const leg = { id: 1, account: 'buyer_refund_payable', amount_usd: '-10.27' };
  it('descuenta lo ya entregado de la cuenta por devolver', () => {
    expect(refundBalance([leg, { ...leg, id: 2, amount_usd: '3.20' }], 2)).toEqual({ amount: 7.07, count: 2, last: 2 });
  });
  it('no habilita operaciones con movimientos incompletos, duplicados o saldo desconocido', () => {
    expect(refundBalance([leg], null)).toBeNull();
    expect(refundBalance([leg], 2)).toBeNull();
    expect(refundBalance([leg, leg], 2)).toBeNull();
    expect(refundBalance([], 0)).toBeNull();
    for (const change of [
      { amount_usd: '-1e2' },
      { amount_usd: '-5.252' },
      { amount_usd: 1 },
      { account: 'seller_payable' },
      { id: Number.MAX_SAFE_INTEGER + 1 },
    ]) {
      expect(refundBalance([{ ...leg, ...change }], 1)).toBeNull();
    }
  });
  it('valida la identidad del comprador y de la variante, además del importe', () => {
    const order = {
      id: 'o',
      updated_at: 'hoy',
      number: '0123',
      status: 'placed',
      buyer_id: 'b',
      payment_status: 'unpaid',
      total_usd: 30,
      paid_usd: 0,
      refunded_usd: 0,
    };
    expect(sameOrder(order, { ...order, total_usd: '30.00' })).toBe(true);
    for (const change of [
      { id: 'otro' },
      { updated_at: 'ayer' },
      { buyer_id: 'c' },
      { total_usd: 20 },
      { paid_usd: 1 },
      { payment_status: 'paid' },
      { refunded_usd: 1 },
    ])
      expect(sameOrder(order, { ...order, ...change })).toBe(false);
    const item = {
      id: 'a',
      title: 'Lámpara',
      variant_title: 'Blanca',
      store_id: 't',
      unit_price_usd: 9.99,
      quantity: 2,
      refunded_qty: 0,
      variant_id: 'v',
    };
    expect(sameItem(item, { ...item, unit_price_usd: '9.99' })).toBe(true);
    for (const change of [
      { id: 'd' },
      { variant_id: 'v2' },
      { unit_price_usd: 2 },
      { quantity: 1 },
      { refunded_qty: 1 },
    ])
      expect(sameItem(item, { ...item, ...change })).toBe(false);
  });
});
