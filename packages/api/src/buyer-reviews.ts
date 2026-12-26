import type { BuyerSession } from './buyer-claims';
import type { MyReview, OrderItem } from './types';

export type PurchaseRating = MyReview & { updated_at?: string };
export type RatedItem = OrderItem & {
  orders: { buyer_id: string; number: string; placed_at: string };
  fulfillments: { status: string };
};
type Selection =
  { productId: string; orderId?: string; itemId?: string } | { orderId: string; productId?: string; itemId?: string };
export type ReviewWrite = {
  buyer: string;
  item: OrderItem;
  previous?: PurchaseRating;
  rating: number;
  body: string;
  agreed: string | null;
};
const validId = (id: unknown) => typeof id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
export const changedReview =
  'Esta opinión cambió o la entrega ya no está disponible. Consulta su estado antes de continuar.';
export const uncertainReview = 'No pudimos confirmar si se guardó. Revisa la opinión antes de enviarla otra vez.';
export function editDeadline(review: Pick<MyReview, 'created_at'>) {
  const start = Date.parse(review.created_at);
  return Number.isFinite(start) ? start + 60 * 86400_000 : null;
}
export function canEditReview(review: Pick<MyReview, 'created_at'>, now = Date.now()) {
  const end = editDeadline(review);
  return end !== null && now < end;
}
export function matchesReview(a: PurchaseRating | undefined, b: PurchaseRating | undefined) {
  if (!a || !b) return !a && !b;
  return (
    a.id === b.id &&
    a.order_item_id === b.order_item_id &&
    a.rating === b.rating &&
    (a.body ?? '') === (b.body ?? '') &&
    a.created_at === b.created_at &&
    a.status === b.status &&
    (!a.updated_at || a.updated_at === b.updated_at)
  );
}
export function ratingAllowed(value: number, body: string) {
  return Number.isInteger(value) && value >= 1 && value <= 5 && Array.from(body.trim()).length <= 1000;
}
export function changedRating(previous: PurchaseRating | undefined, rating: number, body: string) {
  return !previous || previous.rating !== rating || (previous.body ?? '').trim() !== body.trim();
}
export function ratingPresent(row: PurchaseRating | undefined, input: ReviewWrite) {
  return (
    !!row &&
    row.order_item_id === input.item.id &&
    row.rating === input.rating &&
    (row.body ?? '').trim() === input.body.trim() &&
    (!input.previous || input.previous.id === row.id)
  );
}
const incomplete = 'No pudimos comprobar todas tus opiniones. Actualiza las compras.';
/** Always scope purchases and reviews to the buyer, including for staff who also buy.
 * Ordered pages and small IN clauses avoid losing older purchases and very long URLs. */
export async function ratingPurchases({ api, assertCurrent }: BuyerSession, buyer: string, filter: Selection) {
  if (
    !validId(buyer) ||
    (!filter.orderId && !filter.productId) ||
    [filter.productId, filter.orderId, filter.itemId].some((k) => k !== undefined && !validId(k))
  )
    throw new Error(changedReview);
  const items: RatedItem[] = [],
    reviews: PurchaseRating[] = [];
  const seen = new Set<string>();
  let expected = 0;
  do {
    await assertCurrent();
    let q = api.client
      .from('order_items')
      .select('*,orders!inner(buyer_id,number,placed_at),fulfillments!inner(status)', { count: 'exact' })
      .eq('orders.buyer_id', buyer)
      .eq('fulfillments.status', 'delivered');
    if (filter.orderId) q = q.eq('order_id', filter.orderId);
    if (filter.productId) q = q.eq('product_id', filter.productId);
    if (filter.itemId) q = q.eq('id', filter.itemId);
    const { data, error, count } = await q.order('id').range(items.length, items.length + 49);
    if (error || !data || count == null || (items.length > 0 && expected !== count) || (!data.length && count > 0))
      throw new Error(incomplete);
    expected = count;
    const batch = data as unknown as RatedItem[];
    for (const item of batch) {
      if (
        !validId(item.id) ||
        seen.has(item.id) ||
        item.orders?.buyer_id !== buyer ||
        item.fulfillments?.status !== 'delivered' ||
        (filter.productId && item.product_id !== filter.productId) ||
        (filter.orderId && item.order_id !== filter.orderId) ||
        (filter.itemId && item.id !== filter.itemId)
      )
        throw new Error(changedReview);
      seen.add(item.id);
    }
    items.push(...batch);
    if (batch.length) {
      await assertCurrent();
      const ids = batch.map((item) => item.id);
      const answers = await api.client
        .from('reviews')
        .select('id,user_id,order_item_id,rating,body,status,created_at,updated_at', { count: 'exact' })
        .eq('user_id', buyer)
        .in('order_item_id', ids);
      if (answers.error || !answers.data || answers.count !== answers.data.length) throw new Error(incomplete);
      const classified = new Set<string>();
      for (const r of answers.data) {
        if (
          r.user_id !== buyer ||
          !ids.includes(r.order_item_id) ||
          classified.has(r.order_item_id) ||
          !['published', 'hidden'].includes(r.status)
        )
          throw new Error(changedReview);
        classified.add(r.order_item_id);
        reviews.push({
          id: r.id,
          order_item_id: r.order_item_id,
          rating: r.rating,
          body: r.body,
          status: r.status as MyReview['status'],
          created_at: r.created_at,
          updated_at: r.updated_at,
        });
      }
    }
  } while (items.length < expected);
  if (items.length !== expected) throw new Error(incomplete);
  await assertCurrent();
  items.sort((a, b) => Date.parse(b.orders.placed_at) - Date.parse(a.orders.placed_at) || a.id.localeCompare(b.id));
  return { items, reviews };
}
export async function currentRating(session: BuyerSession, buyer: string, item: OrderItem) {
  const result = await ratingPurchases(session, buyer, {
    orderId: item.order_id,
    productId: item.product_id,
    itemId: item.id,
  });
  const owned = result.items[0];
  if (
    !owned ||
    owned.store_id !== item.store_id ||
    owned.fulfillment_id !== item.fulfillment_id ||
    owned.variant_id !== item.variant_id
  )
    throw new Error(changedReview);
  return result.reviews[0];
}
export async function writeRating(session: BuyerSession, input: ReviewWrite): Promise<PurchaseRating> {
  const { buyer, item, previous, rating, body, agreed } = input;
  if (!ratingAllowed(rating, body)) throw new Error('Elige de 1 a 5 estrellas y escribe hasta 1000 caracteres.');
  if (!changedRating(previous, rating, body)) throw new Error('La opinión ya está guardada.');
  await session.assertCurrent();
  const [latest, status] = await Promise.all([currentRating(session, buyer, item), session.api.ugc.status()]);
  if (!matchesReview(previous, latest)) throw new Error(changedReview);
  if (latest && !canEditReview(latest)) throw new Error('Terminó el plazo de 60 días para editar esta opinión.');

  if (!status.accepted) {
    if (!agreed || agreed !== status.version)
      throw new Error('Revisa las normas vigentes y acepta la versión actual antes de publicar.');
    await session.assertCurrent();
    await session.api.ugc.accept(agreed);
    if (!matchesReview(latest, await currentRating(session, buyer, item))) throw new Error(changedReview);
  }
  await session.assertCurrent();
  try {
    const result = await session.api.reviews.submit(item.id, rating, body.trim() || null);
    await session.assertCurrent();
    if (!ratingPresent(result, input) || !['published', 'hidden'].includes(result.status))
      throw new Error(uncertainReview);
    return result;
  } catch {
    throw new Error(uncertainReview);
  }
}
