import { describe, expect, it, vi } from 'vitest';
import {
  canEditReview,
  editDeadline,
  ratingAllowed,
  changedRating,
  ratingPresent,
  matchesReview,
  writeRating,
  changedReview,
  uncertainReview,
  ratingPurchases,
  type ReviewWrite,
  type PurchaseRating,
} from '../src/buyer-reviews';
import type { BuyerSession } from '../src/buyer-claims';
import type { OrderItem } from '../src/types';
const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const purchase = {
  id: id(1),
  product_id: id(2),
  store_id: id(3),
  variant_id: id(4),
  order_id: id(5),
  fulfillment_id: id(6),
} as OrderItem;
const buyer = id(7);
const now = new Date().toISOString();
const input: ReviewWrite = { buyer, item: purchase, rating: 4, body: '  Buena compra ', agreed: null };
const row: PurchaseRating = {
  id: id(8),
  order_item_id: purchase.id,
  body: 'Buena compra',
  status: 'published',
  created_at: now,
  updated_at: now,
  rating: 4,
};
function local() {
  const state = {
    owner: buyer,
    accepted: true,
    over: false,
    review: undefined as PurchaseRating | undefined,
    rowCount: 1,
  };
  const submit = vi.fn(async () => row);
  const accept = vi.fn(async () => {
    state.accepted = true;
  });
  const query = (table: string) => {
    let start = 0,
      finish = 49;
    const q = {
      select: () => q,
      eq: () => q,
      in: () => q,
      order: () => q,
      range: (a: number, b: number) => {
        start = a;
        finish = b;
        return q;
      },
      then: (done: (value: unknown) => void) => {
        const all =
          table === 'order_items'
            ? Array.from({ length: state.rowCount }, (_, i) => ({
                ...purchase,
                id: id(i + 1),
                orders: { buyer_id: state.owner, number: String(i), placed_at: now },
                fulfillments: { status: 'delivered' },
              }))
            : state.review
              ? [{ ...state.review, user_id: buyer }]
              : [];
        return done({ data: all.slice(start, finish + 1), count: all.length + (state.over ? 1 : 0), error: null });
      },
    };
    return q;
  };
  const session = {
    assertCurrent: vi.fn(async () => {}),
    api: {
      client: { from: query },
      ugc: { status: async () => ({ version: 'v1', accepted: state.accepted }), accept },
      reviews: { submit },
    },
  } as unknown as BuyerSession;
  return { session, submit, accept, state };
}
describe('opiniones de una compra verificada', () => {
  it('aplica un límite estricto de 60 días desde la creación', () => {
    const end = editDeadline(row)!;
    expect(end - Date.parse(now)).toBe(60 * 86400000);
    expect(canEditReview(row, end - 1)).toBe(true);
    expect(canEditReview(row, end)).toBe(false);
    expect(canEditReview({ created_at: '?' }, 0)).toBe(false);
  });
  it('admite solo estrellas enteras de 1 a 5 y comentario opcional', () => {
    for (const r of [0, 6, 3.2, NaN]) expect(ratingAllowed(r, '')).toBe(false);
    expect(ratingAllowed(1, '')).toBe(true);
    expect(ratingAllowed(5, '😀'.repeat(1000))).toBe(true);
    expect(ratingAllowed(4, 'a'.repeat(1001))).toBe(false);
    expect(changedRating(row, 4, '  Buena compra  ')).toBe(false);
    expect(changedRating(row, 2, '  Buena compra  ')).toBe(true);
  });
  it('solo reconoce la versión y el contenido del artículo evaluado', () => {
    expect(ratingPresent(row, input)).toBe(true);
    expect(ratingPresent({ ...row, order_item_id: id(990) }, input)).toBe(false);
    expect(ratingPresent({ ...row, rating: 3 }, input)).toBe(false);
    expect(matchesReview(row, { ...row, updated_at: 'ayer' })).toBe(false);
    expect(matchesReview(row, { ...row, status: 'hidden' })).toBe(false);
    expect(matchesReview(row, undefined)).toBe(false);
  });
  it('incluye las compras después de las primeras 10 y 50 sin duplicar', async () => {
    const { state, session } = local();
    state.rowCount = 107;
    const result = await ratingPurchases(session, buyer, { productId: id(2) });
    expect(result.items).toHaveLength(107);
    expect(new Set(result.items.map((i) => i.id)).size).toBe(107);
  });
  it('exige la versión actual de las normas antes de enviar', async () => {
    const { state, session, submit, accept } = local();
    state.accepted = false;
    await expect(writeRating(session, input)).rejects.toThrow('normas vigentes');
    await expect(writeRating(session, { ...input, agreed: 'anterior' })).rejects.toThrow('normas vigentes');
    expect(accept).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
    await expect(writeRating(session, { ...input, agreed: 'v1' })).resolves.toEqual(row);
    expect(accept).toHaveBeenCalledExactlyOnceWith('v1');
    expect(submit).toHaveBeenCalledExactlyOnceWith(id(1), 4, 'Buena compra');
  });
  it('no sobrescribe ediciones, cuentas distintas o versiones incompletas', async () => {
    const { state, session, submit } = local();
    state.review = row;
    await expect(writeRating(session, input)).rejects.toThrow(changedReview);
    state.owner = id(99);
    await expect(writeRating(session, input)).rejects.toThrow(changedReview);
    state.owner = buyer;
    state.over = true;
    await expect(writeRating(session, input)).rejects.toThrow('todas tus opiniones');
    expect(submit).not.toHaveBeenCalled();
  });
  it('no publica tras un cambio de sesión entre la carga y la escritura', async () => {
    const { session, submit } = local();
    session.assertCurrent = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error('sesión'));
    await expect(writeRating(session, input)).rejects.toThrow('sesión');
    expect(submit).not.toHaveBeenCalled();
  });
  it('no reintenta ni da por guardada una respuesta de otra compra', async () => {
    const { session, submit } = local();
    submit.mockResolvedValueOnce({ ...row, order_item_id: id(999) });
    await expect(writeRating(session, input)).rejects.toThrow(uncertainReview);
    expect(submit).toHaveBeenCalledTimes(1);
  });
});
