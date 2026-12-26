import type { Href } from 'expo-router';

function id(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
}
export function noticeClaim(kind: string, data: Record<string, unknown> | null | undefined) {
  if (kind !== 'claim_update' || data?.audience === 'store' || !id(data?.claim_id)) return null;
  return data.claim_id;
}
/** Push payloads are links, never proof of access. Resolve claim-only links on the buyer's signed-in screen. */
export function noticeTarget(kind: string, data: Record<string, unknown> | null | undefined): Href | null {
  const d = data ?? {};
  if (d.audience === 'store') return null;
  const claimId = noticeClaim(kind, d);
  if (claimId) return { pathname: '/claim/[fulfillmentId]', params: { fulfillmentId: 'aviso', claimId } };
  if (kind === 'claim_update' && id(d.fulfillment_id))
    return { pathname: '/claim/[fulfillmentId]', params: { fulfillmentId: d.fulfillment_id } };
  if (id(d.order_id)) return { pathname: '/orders/[id]', params: { id: d.order_id } };
  if (id(d.product_id)) return { pathname: '/product/[id]', params: { id: d.product_id } };
  return null;
}
