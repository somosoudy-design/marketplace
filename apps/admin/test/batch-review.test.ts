import { describe, it, expect } from 'vitest';
import {
  availableBatch,
  assignable,
  laterSteps,
  outcome,
  sameBatch,
  sameShipments,
  sameSteps,
  type Batch,
  type Shipment,
} from '../src/lib/batch-review';
const steps = ['confirmed', 'purchased', 'to_locker', 'out_for_delivery', 'delivered', 'cancelled'].map((code, i) => ({
  flow: 'import_order',
  label: code,
  seq: i + 1,
  is_terminal: i >= 4,
  code,
  requires_payment: i >= 3 ? 'full' : i ? 'down_payment' : null,
  seller_can_set: false,
  notify_buyer: true,
}));
const batch: Batch = {
  id: '1',
  code: 'MAR-25',
  carrier: null,
  tracking_number: null,
  description: null,
  created_at: '2026-01-01',
  updated_at: '2026-01-02',
  step_code: 'purchased',
  fulfillments: [{ count: 2 }],
};
const order = {
  id: '1',
  number: 'ABC-22',
  status: 'placed',
  payment_status: 'partially_paid',
  paid_usd: 25,
  total_usd: 50,
  payment_obligations: [{ seq: 1, status: 'paid' }],
};
const row: Shipment = {
  id: 'a',
  seq: 1,
  store_id: 'b',
  order_id: '1',
  flow: 'import_order',
  created_at: '2026-01-01',
  status: 'purchased',
  cargo_batch_id: null,
  eta_max_date: null,
  orders: order,
};
const other = { ...row, id: 'b', seq: 2 };
describe('Lotes', () => {
  it('solo permite etapas posteriores, activas y del mismo flujo', () => {
    expect(laterSteps([...steps, { ...steps[2]!, flow: 'local_stock' }], 'purchased')).toEqual(steps.slice(2, 4));
    expect(laterSteps(steps, 'antiguo')).toEqual([]);
    expect(availableBatch({ ...batch, step_code: 'delivered' }, steps)).toBe(false);
  });
  it('un pago parcial sin anticipo completo queda pendiente', () => {
    expect(outcome(row, steps, steps[2]!)).toBe('advance');
    expect(
      outcome(
        { ...row, orders: { ...order, payment_obligations: [{ seq: 1, status: 'partially_paid' }] } },
        steps,
        steps[2]!,
      ),
    ).toBe('wait');
    expect(outcome(row, steps, steps[3]!)).toBe('wait');
    expect(outcome({ ...row, orders: { ...order, paid_usd: '50.00' } }, steps, steps[3]!)).toBe('advance');
  });
  it('un estado mayor o cerrado no se reescribe, los datos incompletos se señalan', () => {
    for (const status of ['to_locker', 'out_for_delivery', 'delivered', 'cancelled'])
      expect(outcome({ ...row, status }, steps, steps[2]!)).toBe('same');
    for (const f of [
      { ...row, orders: null },
      { ...row, orders: { ...order, paid_usd: '' } },
      { ...row, status: 'no reconocido' },
    ])
      expect(outcome(f, steps, steps[2]!)).toBe('unknown');
  });
  it('solo admite pedidos activos sin lote', () => {
    expect(assignable(row, steps)).toBe(true);
    for (const f of [
      { ...row, orders: null },
      { ...row, orders: { ...order, status: 'cancelled' } },
      { ...row, status: 'delivered' },
      { ...row, cargo_batch_id: 'o' },
      { ...row, flow: 'local_stock' },
    ])
      expect(assignable(f, steps)).toBe(false);
  });
  it('detecta cambios de estado, versión y recuento del lote', () => {
    expect(sameBatch(batch, { ...batch })).toBe(true);
    for (const b of [
      null,
      { ...batch, updated_at: '2026-01-04' },
      { ...batch, step_code: 'confirmed' },
      { ...batch, fulfillments: [{ count: 3 }] },
    ])
      expect(sameBatch(batch, b)).toBe(false);
  });
  it('detecta duplicados, entregas reasignadas y pagos modificados, orden indiferente', () => {
    expect(sameShipments([row, other], [other, row])).toBe(true);
    for (const next of [
      [],
      [row],
      [row, row],
      [row, { ...other, cargo_batch_id: '3' }],
      [row, { ...other, orders: { ...order, payment_obligations: [] } }],
    ])
      expect(sameShipments([row, other], next)).toBe(false);
  });
  it('configuración de aviso y pago debe coincidir al guardar', () => {
    expect(sameSteps(steps, [...steps].reverse())).toBe(true);
    for (const v of [{ notify_buyer: false }, { label: 'Otra etapa' }, { requires_payment: 'full' }])
      expect(sameSteps(steps, [{ ...steps[0]!, ...v }, ...steps.slice(1)])).toBe(false);
  });
});
