import { it, describe, expect, vi } from 'vitest';
import { canCancelBuyerOrder, cancelBuyerOrder } from '../src/buyer-cancellation';
import type { BuyerSession } from '../src/buyer-claims';
import type { OrderDetail } from '../src/types';
const order = {
  id: 'order',
  number: 'P123',
  buyer_id: 'me',
  total_usd: 12,
  paid_usd: 0,
  refunded_usd: 0,
  status: 'placed',
  payment_status: 'unpaid',
  updated_at: 'today',
  order_items: [{ id: 'item', quantity: 1 }],
  payments: [],
  payment_obligations: [],
  fulfillments: [{ id: 'one', status: 'pending' }],
} as unknown as OrderDetail;
function local() {
  const cancel = vi.fn().mockResolvedValue(undefined);
  const detail = vi.fn().mockResolvedValue(order);
  const assertCurrent = vi.fn().mockResolvedValue(undefined);
  const session = { api: { orders: { detail, cancel } }, assertCurrent } as unknown as BuyerSession;
  return { session, cancel, detail, assertCurrent, perform: () => cancelBuyerOrder(session, 'me', order, 'web') };
}
describe('Cancelar desde la compra propia', () => {
  it('solo si el pedido sigue colocado, sin pagar y sin dinero pendiente de revisión', () => {
    expect(canCancelBuyerOrder(order, 'me')).toBe(true);
    for (const patch of [
      { paid_usd: 0.01 },
      { paid_usd: null },
      { payment_status: 'paid' },
      { status: 'cancelled' },
      { buyer_id: 'other' },
      { payments: [{ status: 'pending_verification' }] },
      { payments: [{ status: 'processing' }] },
      { payments: [{ status: 'confirmed' }] },
      { fulfillments: [{ status: 'delivered' }] },
    ])
      expect(canCancelBuyerOrder({ ...order, ...patch } as OrderDetail, 'me')).toBe(false);
  });
  it.each([
    { updated_at: 'new' },
    { total_usd: 2 },
    { payments: [{ status: 'pending_verification' }] },
    { order_items: [{ id: 'item', quantity: 2 }] },
    { buyer_id: 'other' },
    { id: 'other' },
  ])('revisa cambios antes de enviar %o', async (patch) => {
    const { detail, perform, cancel } = local();
    detail.mockResolvedValue({ ...order, ...patch });
    const result = await perform();
    expect(result.status).toBe('changed');
    expect(cancel).not.toHaveBeenCalled();
    expect(detail).toHaveBeenCalledWith('order', 'me');
    if ('id' in patch || 'buyer_id' in patch) expect(result.latest).toBeNull();
  });
  it('rechaza el cambio de sesión entre lectura y envío', async () => {
    const { assertCurrent, cancel, perform } = local();
    assertCurrent
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('session'));
    await expect(perform()).rejects.toThrow('session');
    expect(cancel).not.toHaveBeenCalled();
  });
  it('reconoce la cancelación realizada en otra ventana', async () => {
    const { detail, cancel, perform } = local();
    detail.mockResolvedValue({ ...order, status: 'cancelled' });
    expect((await perform()).status).toBe('cancelled');
    expect(cancel).not.toHaveBeenCalled();
  });
  it('recupera la confirmación tras perder la respuesta', async () => {
    const { detail, cancel, perform } = local();
    detail.mockResolvedValueOnce(order).mockResolvedValue({ ...order, status: 'cancelled' });
    cancel.mockRejectedValue(new Error('offline'));
    expect((await perform()).status).toBe('cancelled');
    expect(cancel).toHaveBeenCalledTimes(1);
  });
  it('mantiene la confirmación aunque la actualización falle', async () => {
    const { detail, cancel, perform } = local();
    detail.mockResolvedValueOnce(order).mockRejectedValue(new Error('offline'));
    expect(await perform()).toEqual({ status: 'cancelled', latest: null });
    expect(cancel).toHaveBeenCalledTimes(1);
  });
  it('distingue rechazo de pérdida de respuesta sin repetir', async () => {
    for (const [e, result] of [
      [{ code: 'invalid_state' }, 'refused'],
      [new Error('network'), 'unknown'],
    ] as const) {
      const { cancel, perform } = local();
      cancel.mockRejectedValue(e);
      expect((await perform()).status).toBe(result);
      expect(cancel).toHaveBeenCalledTimes(1);
    }
  });
});
