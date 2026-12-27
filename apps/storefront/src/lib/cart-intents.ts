'use client';
import { canonicalIntentPayload, createPersistentIntentStore, PendingIntentError } from '@kora/core';
import type { CartIntentResult, ProductDetail, CatalogMetadata } from '@kora/api';
import { resolveProductSelection } from '@kora/core';
import { captureBuyerApi } from './actor-api';
import { browser } from './browser';
import { reviewedSelectionInput } from './catalog-selection';
import { guestError } from './guest-errors';
import { guestCart } from './guest-storage';
let intents: ReturnType<typeof createPersistentIntentStore> | undefined;
const inFlight = new Map<string, { payload: string; promise: Promise<CartIntentResult> }>();
export function addReviewedCart(
  buyerId: string,
  variantId: string,
  quantity: number,
  refresh: () => Promise<unknown>,
): Promise<CartIntentResult> {
  const slot = JSON.stringify([buyerId, variantId]);
  const payload = canonicalIntentPayload({ variantId, quantity });
  const old = inFlight.get(slot);
  if (old)
    return old.payload === payload
      ? old.promise
      : Promise.reject(new Error('Comprueba la incorporación anterior antes de cambiar la cantidad.'));
  const run = async () => {
    if (!navigator.locks)
      throw new Error('Este navegador no puede coordinar el carrito entre pestañas. Usa un navegador actualizado.');
    return navigator.locks.request('mayami.cart.add:' + slot, { ifAvailable: true }, async (lock) => {
      if (!lock) throw new Error('Hay una incorporación en curso en otra pestaña. Espera a comprobarla.');
      const bound = await captureBuyerApi(buyerId);
      intents ??= createPersistentIntentStore(window.localStorage, () => crypto.randomUUID());
      const scope = { actorId: buyerId, operation: 'cart.add', slot: variantId };
      const prior = await intents.read(scope);
      let intent;
      try {
        intent = await intents.prepare(scope, { variantId, quantity });
      } catch (error) {
        if (error instanceof PendingIntentError) {
          const original = JSON.parse(error.pending.payloadJson) as { quantity: number };
          throw new Error(
            `Hay ${original.quantity === 1 ? '1 unidad pendiente' : original.quantity + ' unidades pendientes'} de confirmar. Vuelve a esa cantidad para comprobar el resultado.`,
          );
        }
        throw error;
      }
      await bound.assertCurrent();
      let receipt: CartIntentResult;
      try {
        receipt = await bound.api.cart.addWithIntent(variantId, quantity, intent.key);
      } catch (error) {
        if (
          !prior &&
          ['unavailable', 'sold_out', 'invalid_input', 'rate_limited'].includes((error as { code?: string }).code ?? '')
        ) {
          await bound.assertCurrent();
          await intents.complete(intent);
        }
        throw error;
      }
      await bound.assertCurrent();
      await refresh();
      await bound.assertCurrent();
      await intents.complete(intent);
      return receipt;
    });
  };
  const promise = run().finally(() => {
    if (inFlight.get(slot)?.promise === promise) inFlight.delete(slot);
  });
  inFlight.set(slot, { payload, promise });
  return promise;
}

/** Both product surfaces resolve from the exact same reviewed snapshot. */
export async function addCatalogSelection(
  product: ProductDetail,
  metadata: CatalogMetadata,
  selection: { variantId: string; quantity: number },
  buyerId: string | undefined,
  refresh: () => Promise<unknown>,
  retrySync: () => void,
): Promise<CartIntentResult> {
  const { variantId, quantity } = selection;
  const choice = resolveProductSelection(reviewedSelectionInput(product, metadata), variantId);
  const option = metadata.variants.find((v) => v.variant_id === variantId);
  if (
    metadata.product_id !== product.id ||
    !choice.canBuy ||
    !choice.variant ||
    !option ||
    choice.price_usd == null ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > choice.maxQuantity
  ) {
    throw new Error('Revisa la opción y la cantidad antes de agregar.');
  }
  if (buyerId) return addReviewedCart(buyerId, variantId, quantity, refresh);
  try {
    const { data, error } = await browser().client.auth.getSession();
    if (error || data.session) throw new Error('Tu sesión cambió. Revisa el carrito antes de agregar más.');
    const receipt = await guestCart.add(
      {
        product_id: product.id,
        variant_id: variantId,
        quantity,
        title: product.title,
        variant_title: option.title,
        image_path:
          choice.cover?.path ??
          (metadata.variants.length === 1 && choice.mediaState === 'unclassified'
            ? (metadata.general_images?.[0]?.path ?? null)
            : null),
        price_usd: choice.price_usd,
        availability: product.availability,
        product_condition: choice.condition,
      },
      choice.maxQuantity,
    );
    // Sign-in may finish while the device is waiting for another tab's storage lock.
    retrySync();
    return { ...receipt, replayed: false };
  } catch (error) {
    throw guestError(error);
  }
}
