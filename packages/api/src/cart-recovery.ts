import {
  canonicalIntentPayload,
  createPersistentIntentStore,
  intentStorageKey,
  IntentStorageError,
  type PersistentIntent,
} from '@kora/core';
import { cartCancellationReceipt } from './guest-receipts';
import type { CartCancelInput, CheckoutSummary, ProductDetail } from './types';

type Store = ReturnType<typeof createPersistentIntentStore>;
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const operation = 'cart.add';
export type PendingAddition = Readonly<{ intent: PersistentIntent; quantity: number }>;

export function isAdditionKey(actorId: string, key: string) {
  // Use the same escaping as the writer, including for old sessions.
  return key.startsWith(intentStorageKey({ actorId, operation, slot: '_' }).slice(0, -1));
}

function addition(intent: PersistentIntent, actorId: string): PendingAddition {
  const { slot, payloadJson, key, createdAt } = intent;
  try {
    const { variantId, quantity } = JSON.parse(payloadJson);
    if (
      intent.actorId !== actorId ||
      intent.operation !== operation ||
      !uuid.test(slot) ||
      typeof key !== 'string' ||
      !/^[a-z\d_-]{8,80}$/i.test(key) ||
      !Number.isSafeInteger(createdAt) ||
      createdAt < 0 ||
      createdAt > 8640000000000000 ||
      slot !== variantId ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > 100 ||
      payloadJson !== canonicalIntentPayload({ variantId, quantity })
    )
      throw new IntentStorageError();
    return { intent, quantity };
  } catch {
    throw new IntentStorageError();
  }
}

/** Inspect only this buyer's additions. No credentials, checkout or guest records are read. */
export async function pendingCartAdditions(store: Store, actorId: string, keys: readonly string[]) {
  const rows: PendingAddition[] = [];
  for (const key of new Set(keys)) {
    if (!isAdditionKey(actorId, key)) continue;
    const slot = key.slice(key.lastIndexOf(':') + 1);
    if (!uuid.test(slot) || key !== intentStorageKey({ actorId, operation, slot })) throw new IntentStorageError();
    const intent = await store.read({ actorId, operation, slot });
    if (intent) rows.push(addition(intent, actorId));
  }
  return rows.sort((a, b) => a.intent.createdAt - b.intent.createdAt);
}

/** Only a complete cart can replace what the buyer sees after a lost reply. It may legitimately
 * differ from the historical receipt if the quantity was changed later on another device. */
export function checkedCartSummary(cart: CheckoutSummary): CheckoutSummary {
  const fail = () => new Error('No pudimos actualizar el carrito. Vuelve a comprobarlo.');
  if (
    !cart ||
    !Array.isArray(cart.groups) ||
    cart.groups.some((group) => !Array.isArray(group?.lines) || !group.lines.length) ||
    !Array.isArray(cart.plans) ||
    !Number.isSafeInteger(cart.issues) ||
    cart.issues < 0 ||
    !Number.isFinite(cart.items_usd) ||
    cart.items_usd < 0
  )
    throw fail();
  const lines = cart.groups.flatMap((group) => group.lines);
  if (
    // In checkout_private, line_count increments once per delivery group, not per SKU.
    cart.groups.length !== cart.line_count ||
    lines.some(
      (line) =>
        typeof line?.variant_id !== 'string' ||
        !uuid.test(line.variant_id) ||
        !Number.isSafeInteger(line.quantity) ||
        line.quantity < 1,
    ) ||
    new Set(lines.map((line) => line.variant_id.toLowerCase())).size !== lines.length
  )
    throw fail();
  return cart;
}

type Access = {
  assertCurrent: () => Promise<void>;
  api: {
    cart: {
      cancelIntent: (input: CartCancelInput, key: string) => Promise<unknown>;
      summaryReviewed: () => Promise<CheckoutSummary>;
    };
  };
};

/** Buyer-initiated only, inside the same per-option lock as add. The endpoint seals an
 * unanswered attempt or returns its original receipt. Never send a second cart_add. */
export async function checkCartAddition(access: Access, store: Store, actorId: string, selected: PendingAddition) {
  const { intent } = selected;
  const { quantity } = addition(intent, actorId);
  const stale = () => new Error('Tu carrito cambió. Actualízalo antes de continuar.');
  if (quantity !== selected.quantity) throw stale();
  const assertReserved = async () => {
    await access.assertCurrent();
    const current = await store.read(intent);
    if (
      !current ||
      current.key !== intent.key ||
      current.payloadJson !== intent.payloadJson ||
      current.createdAt !== intent.createdAt
    )
      throw stale();
    await access.assertCurrent();
  };
  await assertReserved();
  const request = { operation: 'add', payload: { variant_id: intent.slot, quantity } } as const;
  const result = cartCancellationReceipt(request, await access.api.cart.cancelIntent(request, intent.key));
  await access.assertCurrent();
  const summary = checkedCartSummary(await access.api.cart.summaryReviewed());
  await assertReserved();
  if (!(await store.complete(intent))) throw stale();
  await access.assertCurrent();
  const current = summary.groups.flatMap((group) => group.lines).find((line) => line.variant_id === intent.slot);
  const units = current?.quantity;
  const notice =
    result.state === 'cancelled'
      ? 'El cambio no se guardó. Puedes volver a elegir el producto.'
      : !units
        ? 'El cambio se guardó en su momento. El producto ya no está en tu carrito.'
        : 'El cambio ya se había guardado. Ahora tienes ' +
          (units === 1 ? '1 unidad' : units + ' unidades') +
          ' de esta opción.';
  return { summary, notice, cancelled: result.state === 'cancelled', currentUnits: units };
}

// Older attempts carry only the option ID. A product ID is an optional display hint,
// outside the payload and key. It cannot change the operation, price or quantity.
export function additionProductId(row?: PendingAddition) {
  const id = (row?.intent as (PersistentIntent & { productId?: unknown }) | undefined)?.productId;
  return typeof id === 'string' && uuid.test(id) ? id : undefined;
}
export function matchingAdditionProduct(row?: PendingAddition, product?: ProductDetail | null) {
  return row &&
    product &&
    product.id === additionProductId(row) &&
    product.variants?.some((option) => option.id === row.intent.slot)
    ? product
    : null;
}

export function pendingAdditionDescription(
  row: PendingAddition,
  cart?: CheckoutSummary,
  product?: ProductDetail | null,
) {
  const current = cart?.groups.flatMap((group) => group.lines).find((line) => line.variant_id === row.intent.slot);
  const when = new Date(row.intent.createdAt).toLocaleString('es-VE', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
  });
  const units = row.quantity === 1 ? '1 unidad' : row.quantity + ' unidades';
  return {
    title: current?.title ?? matchingAdditionProduct(row, product)?.title,
    detail: units + (row.quantity === 1 ? ' solicitada' : ' solicitadas') + ' · ' + when,
  };
}
