import type { Api, UgcReport, UgcStaffReview } from '@kora/api';
import { describe, expect, it } from 'vitest';
import { nextReviewPage, reportMatches, sameReport, sameReview, verifyReview } from '../src/lib/review-selection';

const review = {
  id: 'review',
  order_item_id: 'item',
  product_id: 'product',
  store_id: 'store',
  user_id: 'buyer',
  rating: 4,
  body: 'Opinion',
  status: 'published',
  hidden_reason: null,
  reply_body: 'Respuesta',
  reply_at: 'ayer',
  reply_status: 'published',
  reply_hidden_reason: null,
  created_at: 'anterior',
} satisfies UgcStaffReview;
const report = {
  id: 'report',
  review_id: 'review',
  status: 'open',
  target: 'reply',
  reason: 'spam',
  detail: null,
  excerpt: 'Respuesta',
  decision: null,
  resolution_note: null,
  created_at: 'hoy',
  resolved_at: null,
} satisfies UgcReport;
describe('contenido que se revisó en Opiniones', () => {
  it('una edición, cambio de tienda o moderación invalida lo leído', () => {
    expect(sameReview(review, { ...review })).toBe(true);
    expect(sameReview(review, undefined)).toBe(false);
    for (const key of Object.keys(review)) expect(sameReview(review, { ...review, [key]: 'otro' })).toBe(false);
  });
  it('se compara la fila exacta y la misma tienda', async () => {
    const calls: unknown[] = [];
    const api = {
      ugc: {
        staffPage: async (args: unknown) => {
          calls.push(args);
          return { items: [review] };
        },
      },
    } as unknown as Api;
    expect(await verifyReview(api, review, 'otra')).toBe(false);
    expect(await verifyReview(api, review, 'store')).toBe(true);
    expect(calls).toEqual([{ storeId: 'store', reviewId: 'review', limit: 1 }]);
  });
  it('no vuelve a resolver una denuncia ni interpreta su motivo como otro', () => {
    expect(sameReport(report, { ...report })).toBe(true);
    expect(sameReport(report, { ...report, status: 'resolved' })).toBe(false);
    expect(sameReport(report, { ...report, target: 'review' })).toBe(false);
    expect(sameReport(report, undefined)).toBe(false);
  });
  it('compara la respuesta y la opinión por separado, incluso si no queda texto', () => {
    expect(reportMatches(report, review)).toBe(true);
    expect(reportMatches(report, { ...review, reply_body: null })).toBe(false);
    expect(reportMatches(report, { ...review, reply_status: 'hidden' })).toBe(false);
    expect(reportMatches(report, { ...review, id: 'otra' })).toBe(false);
    expect(reportMatches({ ...report, target: 'review' }, review)).toBe(false);
    expect(reportMatches({ ...report, target: 'review', excerpt: review.body }, review)).toBe(true);
    expect(reportMatches({ ...report, target: 'review', excerpt: null }, { ...review, body: null })).toBe(false);
  });
  it('sale de la última página solo si se retiró el último elemento', () => {
    expect(nextReviewPage(1, 1, true)).toBe(0);
    expect(nextReviewPage(0, 1, true)).toBe(0);
    expect(nextReviewPage(3, 1, false)).toBe(3);
    expect(nextReviewPage(3, 2, true)).toBe(3);
  });
});
