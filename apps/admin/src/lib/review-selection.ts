import type { Api, UgcReport, UgcStaffReview } from '@kora/api';

const reviewFields = [
  'id',
  'store_id',
  'user_id',
  'order_item_id',
  'product_id',
  'rating',
  'body',
  'status',
  'hidden_reason',
  'reply_body',
  'reply_at',
  'reply_status',
  'reply_hidden_reason',
  'created_at',
] as const;

export function sameReview(seen: UgcStaffReview | undefined, current: UgcStaffReview | undefined) {
  return !!seen && !!current && reviewFields.every((key) => seen[key] === current[key]);
}

export async function verifyReview(api: Api, seen: UgcStaffReview, storeId: string | null) {
  if (storeId !== null && storeId !== seen.store_id) return false;
  const page = await api.ugc.staffPage({ storeId, reviewId: seen.id, limit: 1 });
  return page.items.length === 1 && sameReview(seen, page.items[0]);
}

export function sameReport(seen: UgcReport, current: UgcReport | undefined) {
  return (
    !!current &&
    current.id === seen.id &&
    current.status === 'open' &&
    seen.status === 'open' &&
    current.review_id === seen.review_id &&
    current.target === seen.target &&
    current.reason === seen.reason &&
    current.excerpt === seen.excerpt &&
    current.detail === seen.detail
  );
}

export function reportMatches(report: UgcReport, review: UgcStaffReview | undefined) {
  if (!review || !report.review_id || review.id !== report.review_id || report.status !== 'open') return false;
  const reply = report.target === 'reply' || report.target === 'store_author';
  const visible = reply ? review.reply_status === 'published' && !!review.reply_body : review.status === 'published';
  const text = reply ? review.reply_body : review.body;
  return visible && !!text && text === report.excerpt;
}

export function nextReviewPage(page: number, items: number, removes: boolean) {
  return removes && items === 1 && page > 0 ? page - 1 : page;
}
