import type { BuyerSession } from './buyer-claims';
import type { OrderDetail } from './types';

export const buyerCancellationMessages = {
  changed: 'El pedido cambió. No enviamos la cancelación. Revisa los datos actualizados antes de continuar.',
  failed: 'No pudimos comprobar el pedido. No se envió la cancelación. Actualiza el estado antes de continuar.',
  refused: 'No se pudo cancelar el pedido. Consulta su estado y, si necesitas ayuda, contacta a MAYAMI.',
  unknown: 'No pudimos confirmar la cancelación. Actualiza el estado antes de pagar o volver a intentarlo.',
  cancelled: 'Pedido cancelado. Ya no tienes que pagarlo.',
} as const;

export type CancellationResult = {
  status: keyof typeof buyerCancellationMessages;
  latest: OrderDetail | null;
};

/** Require the same unpaid, unfulfilled purchase the buyer was shown. The
 * cancel_order transaction locks the order and verifies its payments again. */
export function canCancelBuyerOrder(o: OrderDetail, buyer: string) {
  return (
    !!buyer &&
    o.buyer_id === buyer &&
    !!o.id &&
    o.status === 'placed' &&
    o.payment_status === 'unpaid' &&
    o.paid_usd != null &&
    Number(o.paid_usd) === 0 &&
    Number(o.refunded_usd ?? 0) === 0 &&
    Array.isArray(o.payments) &&
    o.payments.every((p) => ['rejected', 'failed'].includes(p.status)) &&
    Array.isArray(o.fulfillments) &&
    !o.fulfillments.some((f) => f.status === 'delivered')
  );
}

function revision(o: OrderDetail) {
  return JSON.stringify([
    o.id,
    o.number,
    o.buyer_id,
    o.status,
    o.payment_status,
    o.total_usd,
    o.updated_at,
    o.plan_code,
    o.order_items.map((i) => [i.id, i.quantity, i.unit_price_usd, i.fulfillment_id]).sort(),
    o.fulfillments.map((f) => [f.id, f.store_id, f.status]).sort(),
    o.payment_obligations.map((p) => [p.id, p.amount_usd, p.paid_usd, p.waived_usd, p.status]).sort(),
    o.payments.map((p) => [p.id, p.status]).sort(),
  ]);
}

export async function cancelBuyerOrder(
  session: BuyerSession,
  buyer: string,
  reviewed: OrderDetail,
  channel: 'web' | 'app',
): Promise<CancellationResult> {
  const { api, assertCurrent } = session;
  if (!canCancelBuyerOrder(reviewed, buyer)) return { status: 'changed', latest: null };
  const read = async () => {
    await assertCurrent();
    const found = await api.orders.detail(reviewed.id, buyer);
    await assertCurrent();
    return found?.id === reviewed.id && found.buyer_id === buyer ? found : null;
  };
  const current = await read();
  if (current?.status === 'cancelled') return { status: 'cancelled', latest: current };
  if (!current || !canCancelBuyerOrder(current, buyer) || revision(reviewed) !== revision(current))
    return { status: 'changed', latest: current };
  await assertCurrent();
  let refused = false,
    success = false;
  try {
    await api.orders.cancel(reviewed.id, 'Cancelado por el comprador desde la ' + channel);
    success = true;
  } catch (error) {
    refused = ['invalid_transition', 'invalid_state', 'cancel_requires_support', 'not_found', 'forbidden'].includes(
      String((error as { code?: unknown })?.code),
    );
  }
  // A lost acknowledgment must never cause a second request. A confirmed
  // cancellation is final even if the next read is briefly unavailable.
  await assertCurrent();
  const found = await read().catch(() => null);
  await assertCurrent();
  if (found?.status === 'cancelled') return { status: 'cancelled', latest: found };
  if (success) return { status: 'cancelled', latest: null };
  return { status: refused ? 'refused' : 'unknown', latest: found };
}
