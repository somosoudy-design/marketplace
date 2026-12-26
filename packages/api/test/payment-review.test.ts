import { describe, expect, it, vi } from 'vitest';
import { createApi } from '../src/api';
import type { KoraClient } from '../src/client';

function local() {
  const rpc = vi.fn(async () => ({ data: { status: 'confirmed' }, error: null }));
  return { rpc, review: createApi({ rpc, from: vi.fn() } as unknown as KoraClient).admin.reviewPayment };
}

describe('Administración de pagos', () => {
  it.each([
    NaN,
    Infinity,
    -Infinity,
    undefined,
    null,
    '',
    'abc',
    '12.39',
    true,
    0,
    -1,
    0.001,
    1.009,
    Number.MAX_SAFE_INTEGER,
  ])('no serializa %s como un pago completo', async (value) => {
    const { rpc, review } = local();
    await expect(review('local', true, { amountReceived: value as number, reason: 'Prueba' })).rejects.toThrow(
      /monto recibido/,
    );
    expect(rpc).not.toHaveBeenCalled();
  });
  it('distingue la aprobación completa de un monto explícito y del rechazo', async () => {
    const { rpc, review } = local();
    await review('local', true);
    await review('local', true, { amountReceived: 0.29, reason: 'Abono' });
    await review('local', false, { reason: 'Revisar referencia' });
    expect(rpc.mock.calls).toEqual([
      ['review_payment', { p_payment_id: 'local', p_approve: true, p_amount_received: null, p_reason: null }],
      ['review_payment', { p_payment_id: 'local', p_approve: true, p_amount_received: 0.29, p_reason: 'Abono' }],
      [
        'review_payment',
        { p_payment_id: 'local', p_approve: false, p_amount_received: null, p_reason: 'Revisar referencia' },
      ],
    ]);
  });
  it('un rechazo nunca puede incluir el monto de otro paso', async () => {
    const { rpc, review } = local();
    await expect(review('local', false, { amountReceived: 1, reason: 'Nota' })).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  });
});
