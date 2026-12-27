import type {
  CartCancelInput,
  CartIntentCancellation,
  CartMergeIntentResult,
  FavoriteMergeIntentResult,
} from './types';
import { cartAdditionReceipt } from './cart-quantity';

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

const notConfirmed = () =>
  new Error('No pudimos confirmar el cambio. Tus productos siguen guardados en este dispositivo.');

/** A merge acknowledges lines, not the sum of quantities. Keep the reservation on an unconfirmed reply. */
export function cartMergeReceipt(lineCount: number, value: unknown): CartMergeIntentResult {
  const row = record(value);
  if (
    !row ||
    !Number.isSafeInteger(lineCount) ||
    lineCount < 0 ||
    lineCount > 50 ||
    row.accepted !== lineCount ||
    typeof row.replayed !== 'boolean'
  )
    throw notConfirmed();
  return { accepted: lineCount, replayed: row.replayed };
}

/** A cancellation can report the original result. It never reverses an earlier successful write. */
export function cartCancellationReceipt(request: CartCancelInput, value: unknown): CartIntentCancellation {
  const row = record(value);
  if (!row || row.operation !== request.operation || typeof row.replayed !== 'boolean') throw notConfirmed();
  if (row.state === 'cancelled' && !('result' in row)) {
    return { state: 'cancelled', operation: request.operation, replayed: row.replayed };
  }
  const saved = record(row.result);
  if (row.state !== 'completed' || row.replayed !== true || !saved || 'replayed' in saved) throw notConfirmed();
  if (request.operation === 'merge') {
    const { accepted } = cartMergeReceipt(request.payload.length, { ...saved, replayed: true });
    return { state: 'completed', operation: 'merge', result: { accepted }, replayed: true };
  }
  const { variant_id, quantity } = cartAdditionReceipt(request.payload.variant_id, { ...saved, replayed: true });
  return { state: 'completed', operation: 'add', result: { variant_id, quantity }, replayed: true };
}

/** Existing favorites are accepted too. A replay is historical and must never recreate a later removal. */
export function favoritesMergeReceipt(request: readonly string[], value: unknown): FavoriteMergeIntentResult {
  const row = record(value);
  const expected = new Set(request.map((id) => id.toLowerCase()));
  if (
    !row ||
    !expected.size ||
    expected.has('') ||
    request.length > 100 ||
    row.accepted !== expected.size ||
    typeof row.inserted !== 'number' ||
    !Number.isSafeInteger(row.inserted) ||
    row.inserted < 0 ||
    row.inserted > expected.size ||
    typeof row.replayed !== 'boolean' ||
    !Array.isArray(row.product_ids) ||
    row.product_ids.length !== expected.size
  )
    throw notConfirmed();
  const product_ids: string[] = [];
  for (const id of row.product_ids) {
    if (typeof id !== 'string' || !expected.delete(id.toLowerCase())) throw notConfirmed();
    product_ids.push(id);
  }
  return { accepted: product_ids.length, inserted: row.inserted, product_ids, replayed: row.replayed };
}
