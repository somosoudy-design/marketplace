import { CLAIM_REASON_LABEL } from '@kora/core';
import { run, type Api } from './api';
import type { Claim, ClaimMessage } from './types';
import type { ClaimAudience, ClaimUgcStatus } from './claim-ugc';

// Both the storefront and the native app bind these operations to the account
// that opened the editor. The server still owns access, timing and delivery.
export type BuyerSession = { api: Api; assertCurrent: () => Promise<void> };
export type BuyerCase = Pick<
  Claim,
  | 'id'
  | 'number'
  | 'order_id'
  | 'buyer_id'
  | 'store_id'
  | 'fulfillment_id'
  | 'status'
  | 'reason'
  | 'created_at'
  | 'updated_at'
  | 'resolution'
>;
export type BuyerMessage = Pick<ClaimMessage, 'id' | 'claim_id' | 'author_role' | 'body' | 'created_at'> & {
  hidden?: boolean;
  content_version?: number;
  audience?: ClaimAudience;
};
export type BuyerDelivery = { id: string; store_id: string; status: string; stores: { name: string } | null };
export type ClaimOrder = {
  id: string;
  number: string;
  status: string;
  buyer_id: string;
  fulfillments: BuyerDelivery[];
};
export type BuyerCaseView = {
  delivery: BuyerDelivery;
  order: ClaimOrder;
  cases: BuyerCase[];
  current: BuyerCase | null;
  canOpen: boolean;
};

export const buyerCaseLabel: Record<Claim['status'], string> = {
  open: 'Esperando a la tienda',
  seller_responded: 'La tienda respondió',
  escalated: 'En revisión por MAYAMI',
  resolved: 'Resuelto',
  rejected: 'Cerrado sin cambios',
};
export function caseIsActive(status: Claim['status']) {
  return status === 'open' || status === 'seller_responded' || status === 'escalated';
}
export function canReportDelivery(status: string, orderStatus: string) {
  return (
    orderStatus !== 'cancelled' &&
    ['delivered', 'dispatched', 'in_transit', 'out_for_delivery', 'ready_for_pickup'].includes(status)
  );
}
export function replyDeadline(created: string, hours: number | undefined) {
  if (hours === undefined || !Number.isFinite(hours) || hours < 0 || !Number.isFinite(Date.parse(created))) return null;
  const end = Date.parse(created) + hours * 3600_000;
  return Number.isFinite(new Date(end).getTime()) ? end : null;
}
export function interventionAvailable(
  active: Pick<BuyerCase, 'status' | 'created_at'>,
  hours: number | undefined,
  now: number,
) {
  if (active.status === 'seller_responded') return true;
  const end = replyDeadline(active.created_at, hours);
  return active.status === 'open' && end !== null && now >= end;
}
export function validClaimText(text: string, isNew: boolean) {
  const size = Array.from(text.trim()).length;
  return size >= (isNew ? 10 : 1) && size <= 2000;
}
export const validClaimReason = (reason: string) => Object.hasOwn(CLAIM_REASON_LABEL, reason);

const uuid = (value: string) => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const fields = 'id,number,order_id,buyer_id,store_id,fulfillment_id,status,reason,created_at,updated_at,resolution';
function unavailable() {
  return new Error('No encontramos esta entrega en tu cuenta. Vuelve a Mis pedidos.');
}
export async function buyerCaseIndex({ api, assertCurrent }: BuyerSession, buyerId: string, orderId: string) {
  if (!uuid(orderId) || !uuid(buyerId)) throw unavailable();
  const records: BuyerCase[] = [];
  let expected = 0;
  do {
    await assertCurrent();
    const { data, error, count } = await api.client
      .from('claims')
      .select(fields, { count: 'exact' })
      .eq('buyer_id', buyerId)
      .eq('order_id', orderId)
      .order('created_at', { ascending: false })
      .order('id')
      .range(records.length, records.length + 99);
    if (error || !data || count == null || (records.length && expected !== count) || (!data.length && count))
      throw new Error('No pudimos consultar todos los reclamos de este pedido. Vuelve a intentarlo.');
    expected = count;
    records.push(...data);
  } while (records.length < expected);
  if (records.length !== expected || new Set(records.map((r) => r.id)).size !== expected)
    throw new Error('El historial de este pedido cambió. Vuelve a intentarlo.');
  await assertCurrent();
  return records.filter((item) => item.buyer_id === buyerId && item.order_id === orderId);
}
export function currentBuyerCase(rows: BuyerCase[], deliveryId: string) {
  const cases = rows.filter((item) => item.fulfillment_id === deliveryId);
  return cases.find((item) => caseIsActive(item.status)) ?? cases[0] ?? null;
}
export async function caseFromNotification({ api, assertCurrent }: BuyerSession, buyerId: string, claimId: string) {
  if (!uuid(claimId) || !uuid(buyerId)) throw unavailable();
  await assertCurrent();
  const item = await run<Pick<BuyerCase, 'id' | 'buyer_id' | 'order_id' | 'fulfillment_id'> | null>(
    api.client
      .from('claims')
      .select('id,buyer_id,order_id,fulfillment_id')
      .eq('buyer_id', buyerId)
      .eq('id', claimId)
      .maybeSingle(),
  );
  await assertCurrent();
  if (!item || item.id !== claimId || item.buyer_id !== buyerId || !uuid(item.order_id) || !uuid(item.fulfillment_id))
    throw unavailable();
  return item;
}
export async function buyerCaseView(
  session: BuyerSession,
  buyerId: string,
  deliveryId: string,
  orderId?: string,
): Promise<BuyerCaseView> {
  if (!uuid(buyerId) || !uuid(deliveryId) || (orderId !== undefined && !uuid(orderId))) throw unavailable();
  await session.assertCurrent();
  let q = session.api.client
    .from('orders')
    .select('id,number,status,buyer_id,fulfillments!inner(id,status,store_id,stores(name))')
    .eq('buyer_id', buyerId)
    .eq('fulfillments.id', deliveryId);
  if (orderId) q = q.eq('id', orderId);
  const order = await run<ClaimOrder | null>(q.maybeSingle());
  const delivery = order?.fulfillments.find((f) => f.id === deliveryId);
  if (!order || !delivery || order.buyer_id !== buyerId || (orderId && order.id !== orderId)) throw unavailable();
  const cases = (await buyerCaseIndex(session, buyerId, order.id)).filter(
    (row) => row.fulfillment_id === deliveryId && row.store_id === delivery.store_id,
  );
  const current = currentBuyerCase(cases, deliveryId);
  return {
    order,
    delivery,
    cases,
    current,
    canOpen: canReportDelivery(delivery.status, order.status) && !(current && caseIsActive(current.status)),
  };
}

export function buyerVisibleMessages(entries: BuyerMessage[], claimId: string) {
  return entries
    .filter(
      (m) =>
        m.claim_id === claimId &&
        (m.audience === undefined || m.audience === 'participants' || m.audience === 'buyer_admin'),
    )
    .map((m) => ({
      id: m.id,
      claim_id: m.claim_id,
      author_role: m.author_role,
      created_at: m.created_at,
      body: m.hidden ? 'Mensaje retirado por moderación' : m.body,
      hidden: m.hidden === true,
      content_version: m.content_version,
      audience: m.audience,
    }));
}

export async function buyerConversation({ api, assertCurrent }: BuyerSession, claim: BuyerCase, buyerId: string) {
  if (buyerId !== claim.buyer_id || !uuid(claim.id)) throw unavailable();
  await assertCurrent();
  const controls = await api.claimUgc.status(claim.id);
  if (controls.actor_role !== 'buyer') throw unavailable();
  const entries: BuyerMessage[] = [];
  let total = 0;
  do {
    await assertCurrent();
    const { data, error, count } = await api.client
      .from('claim_messages')
      .select('*', { count: 'exact' })
      .eq('claim_id', claim.id)
      .order('created_at')
      .order('id')
      .range(entries.length, entries.length + 99);
    if (error || !data || count === null || (!data.length && count > 0) || (entries.length > 0 && total !== count))
      throw new Error('No pudimos cargar el historial completo. Actualiza la conversación.');
    total = count;
    entries.push(...(data as unknown as BuyerMessage[]));
  } while (entries.length < total);
  if (entries.length !== total || new Set(entries.map((m) => m.id)).size !== entries.length)
    throw new Error('Hay cambios en la conversación. Actualiza el historial.');
  await assertCurrent();
  return { controls, messages: buyerVisibleMessages(entries, claim.id) };
}

type CaseIntent =
  | { type: 'open'; reason: string; text: string; agreed: string | null }
  | { type: 'message'; text: string; controls: ClaimUgcStatus; agreed: string | null }
  | { type: 'escalate'; controls: ClaimUgcStatus }
  | { type: 'block'; blocked: boolean; controls: ClaimUgcStatus };
export type BuyerCaseIntent = CaseIntent;
export const claimChanged = 'Hay cambios en esta entrega. Actualiza el reclamo antes de continuar.';
export const caseUnknown = 'No se pudo confirmar el resultado. Revisa el historial antes de intentarlo de nuevo.';
export function sameBuyerCase(seen: BuyerCaseView, fresh: BuyerCaseView) {
  return (
    seen.order.id === fresh.order.id &&
    seen.order.buyer_id === fresh.order.buyer_id &&
    seen.delivery.id === fresh.delivery.id &&
    seen.delivery.store_id === fresh.delivery.store_id &&
    seen.current?.id === fresh.current?.id &&
    seen.current?.status === fresh.current?.status &&
    seen.current?.updated_at === fresh.current?.updated_at
  );
}

// Never retry a write after a network error. The caller keeps the draft on screen
// until a fresh read has shown the user whether anything reached the server.
export async function submitBuyerCase(session: BuyerSession, seen: BuyerCaseView, intent: CaseIntent) {
  const { api, assertCurrent } = session;
  const buyer = seen.order.buyer_id;
  const fresh = await buyerCaseView(session, buyer, seen.delivery.id, seen.order.id);
  const current = fresh.current;
  if (!sameBuyerCase(seen, fresh)) throw new Error(claimChanged);
  if (intent.type === 'open') {
    if (!fresh.canOpen) throw new Error('Ya no se puede abrir otro reclamo para esta entrega. Revisa su estado.');
    if (!validClaimReason(intent.reason) || !validClaimText(intent.text, true))
      throw new Error('Elige el motivo y describe el problema en 10 a 2000 caracteres.');
  } else {
    if (!current || (!caseIsActive(current.status) && intent.type !== 'block')) throw new Error(claimChanged);
    const latest = await api.claimUgc.status(current.id);
    if (
      latest.actor_role !== 'buyer' ||
      intent.controls.actor_role !== 'buyer' ||
      latest.enabled !== intent.controls.enabled ||
      latest.blocked !== intent.controls.blocked ||
      latest.own_block !== intent.controls.own_block
    )
      throw new Error(claimChanged);
    if (intent.type === 'block' && (!latest.enabled || latest.own_block === intent.blocked))
      throw new Error(claimChanged);
    if (intent.type === 'message' && !validClaimText(intent.text, false))
      throw new Error('Escribe un mensaje de hasta 2000 caracteres.');
    if (
      intent.type === 'escalate' &&
      !interventionAvailable(
        current,
        current.status === 'open' ? await api.claims.responseHours() : undefined,
        Date.now(),
      )
    )
      throw new Error('La tienda aún está dentro del plazo para responder.');
  }
  if (intent.type === 'open' || intent.type === 'message') {
    await assertCurrent();
    const policy = await api.ugc.status();
    if (!policy.accepted) {
      if (policy.version !== intent.agreed) throw new Error('Revisa y acepta las normas vigentes antes de enviar.');
      await assertCurrent();
      await api.ugc.accept(policy.version);
    }
  }
  await assertCurrent();
  try {
    if (intent.type === 'open') {
      await api.claims.open(fresh.delivery.id, intent.reason, intent.text.trim());
    } else if (intent.type === 'block') {
      await api.claimUgc.setBlock(current!.id, intent.blocked);
    } else if (intent.type === 'escalate') {
      await api.claims.escalate(current!.id);
    } else {
      await api.claims.post(current!.id, intent.text.trim());
    }
    await assertCurrent();
  } catch {
    throw new Error(caseUnknown);
  }
}

/** A lost reply must not turn an opening description into a reply to an existing case.
 * Only a new message from the buyer with the same body is conclusive. */
export function reconcileBuyerText(
  previous: BuyerCaseView,
  latest: BuyerCaseView,
  intent: BuyerCaseIntent,
  before: readonly BuyerMessage[],
  after: readonly BuyerMessage[],
): 'found' | 'review' | 'changed' {
  if (intent.type !== 'message' && intent.type !== 'open') return 'review';
  const current = latest.current;
  if (
    previous.order.buyer_id !== latest.order.buyer_id ||
    previous.delivery.id !== latest.delivery.id ||
    previous.order.id !== latest.order.id ||
    previous.delivery.store_id !== latest.delivery.store_id
  )
    return 'changed';
  const target =
    current &&
    (intent.type === 'message'
      ? current.id === previous.current?.id
      : current.reason === intent.reason && !previous.cases.some((row) => row.id === current.id));
  if (
    target &&
    after.some(
      (row) =>
        row.claim_id === current.id &&
        row.author_role === 'buyer' &&
        !row.hidden &&
        !before.some((old) => old.id === row.id) &&
        row.body?.trim() === intent.text.trim(),
    )
  )
    return 'found';
  if (intent.type === 'open') return latest.canOpen ? 'review' : 'changed';
  return current?.id === previous.current?.id && current && caseIsActive(current.status) ? 'review' : 'changed';
}
