// Typed, error-normalized access to the marketplace backend. Shared by the Expo app and the web panel.
import {cartAdditionReceipt} from './cart-quantity';
import {checkedCartSummary} from './cart-recovery';
import {cartMergeReceipt, cartCancellationReceipt, favoritesMergeReceipt} from './guest-receipts';
import {favoriteEntries,type FavoriteEntry} from './favorite-state';
// All business rules (prices, stock, rates, balances, permissions) are enforced in the database; this layer only
// shapes requests and turns database hints into friendly errors (AppError from @kora/core).
import { addressSchema, type AddressInput, toAppError, sellerNumericChangesSchema, type AppError } from '@kora/core';
import { publicOffersBySlug, offerWithVariant, type LegacyOffer } from './product-destinations';
import { editorialOrder, orderedCollection, readCollection } from './collections';
import { createClaimUgcApi } from './claim-ugc';
import { createUgcApi } from './ugc';
import type { KoraClient } from './client';
import type {
  CatalogMetadata,
  CatalogConditionResult,
  CatalogMediaResult,
  ProductCondition,
  ReviewedCheckoutSummary,
  CartIntentResult,
  CartMergeIntentResult,
  FavoriteMergeIntentResult,
  CartIntentCancellation,
  CartCancelInput,
  Address,
  Category,
  City,
  CheckoutSummary,
  Claim,
  ClaimWithContext,
  ClaimMessage,
  FulfillmentStep,
  HomeFeed,
  Notification,
  OrderDetail,
  Order,
  OrderItem,
  Payment,
  PaymentMethod,
  PaymentQuote,
  PlaceOrderResult,
  ProductCard,
  ProductDetail,
  Profile,
  MyReview,
  ProductReviews,
  ProductQuestion,
  ProductQuestions,
  QuestionInboxFilter,
  PricingSnapshot,
  PricingToday,
  ProductCosts,
  ProductPricing,
  RateStatus,
  PushHealth,
  SupportContact,
  RecommendationMetrics,
  StoreProfile,
  Region,
  SearchParams,
  ShippingSelection,
  StartOnlineResult,
  Store,
  SellerEditableProduct,
  SellerProductInput,
  SellerProductReview,
  SellerProductChanges,
  SellerProductSaveResult,
  SellerStoreInput,
  SellerDashboard,
  SellerProduct,
  SellerFulfillment,
  SubmitPaymentInput,
  SubmitPaymentResult,
} from './types';

export class ApiError extends Error implements AppError {
  code: string;
  detail?: string;
  override cause?: unknown;
  constructor(e: AppError) {
    super(e.message);
    this.name = 'ApiError';
    this.code = e.code;
    this.detail = e.detail;
    this.cause = e.cause;
  }
}

/** Awaits a supabase-js query and throws ApiError (with Spanish copy) on failure. */
export async function run<T>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  let res: { data: unknown; error: unknown };
  try {
    res = await p;
  } catch (e) {
    throw new ApiError(toAppError(e));
  }
  if (res.error) throw new ApiError(toAppError(res.error));
  return res.data as T;
}

/** Random idempotency key. Generate once per user intent (e.g. when the checkout screen mounts), not per tap. */
export function newIdempotencyKey(prefix = 'k'): string {
  const c = globalThis.crypto;
  const id = c?.randomUUID ? c.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${id}`;
}

// The generated Database type describes jsonb results as Json; these RPC helpers keep call sites typed.
type Rpc = (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;

export function createApi(client: KoraClient) {
  const rpc: Rpc = (fn, args) => (client.rpc as unknown as Rpc)(fn, args);
  const from = (table: string) => (client.from as unknown as (t: string) => any)(table);

  const catalog = {
    /** Batch-local filter, not a global search/pagination filter. Missing legacy condition is not inferred. */
    metadata: (productIds: string[], condition?: ProductCondition | null) =>
      run<CatalogMetadata[]>(rpc('catalog_metadata', { p_ids: productIds, p_condition: condition ?? null })),
    productCommercial: (productId: string) =>
      run<ProductDetail | null>(rpc('product_detail_commercial', { p_id: productId })),
    /** Public catalog cards for a device-local selection; visibility stays enforced by the existing view. */
    cardsByIds: (productIds: string[]) => productCardsByIds(productIds),
    home: () => run<HomeFeed>(rpc('home_feed')),
    collection: (slug: string) => readCollection(client, slug),
    search: (p: SearchParams = {}) =>
      editorialOrder(p) ? orderedCollection(client, p, productCardsByIds) : run<ProductCard[]>(
        rpc('search_products', {
          p_query: p.query ?? null,
          p_category: p.category ?? null,
          p_store: p.store ?? null,
          p_availability: p.availability?.length ? p.availability : null,
          p_min_price: p.minPrice ?? null,
          p_max_price: p.maxPrice ?? null,
          p_sort: p.sort ?? 'relevance',
          p_limit: p.limit ?? 24,
          p_offset: p.offset ?? 0,
          p_collection: p.collection ?? null,
        }),
      ),
    product: (id: string) => run<ProductDetail | null>(rpc('product_detail', { p_id: id })),
    productIdBySlug: async (slug: string) => {
      const rows = await publicOffersBySlug(client, slug);
      return rows.length === 1 ? rows[0]!.id : null;
    },
    productMatchesBySlug: (slug: string, page?: number) => publicOffersBySlug(client, slug, page),
    productForVariant: (matches: LegacyOffer[], option: string | undefined) => offerWithVariant(client, matches, option),
    categories: () => run<Category[]>(from('categories').select('*').eq('active', true).order('sort')),
    // An incomplete read must never remove a valid department from navigation.
    categoryCoverage: async (store?: string): Promise<string[] | null> => {
      let query = from('product_cards').select('category_id', { count: 'exact' })
        .eq('moderation_status', 'published').eq('store_status', 'active').eq('is_demo', false);
      if (store) query = query.eq('store_slug', store);
      const { data, count, error } = await query.limit(1000);
      if (error || !Array.isArray(data) || !data.length || count !== data.length
        || data.some(row => typeof row?.category_id !== 'string' || !row.category_id)) return null;
      return [...new Set<string>(data.map(row => row.category_id))];
    },
    store: (slug: string) => run<Store | null>(from('stores').select('*').eq('slug', slug).maybeSingle()),
    recommended: (limit = 12, exclude: string[] = []) =>
      run<ProductCard[]>(rpc('recommended_products', { p_limit: limit, p_exclude: exclude })),
    recentlyViewed: (limit = 12) => run<ProductCard[]>(rpc('recently_viewed', { p_limit: limit })),
    track: (kind: 'view' | 'search' | 'add_to_cart' | 'favorite' | 'category_view' | 'store_view', ids: { productId?: string; categoryId?: string; storeId?: string; query?: string } = {}) =>
      run<void>(
        rpc('track_event', {
          p_kind: kind,
          p_product_id: ids.productId ?? null,
          p_category_id: ids.categoryId ?? null,
          p_store_id: ids.storeId ?? null,
          p_query: ids.query ?? null,
        }),
      ).catch(() => undefined), // signals are best-effort and never block the UI
    rate: (pair = 'USD/VES') => run<RateStatus>(rpc('rate_status', { p_pair: pair })),
    /** The day's gap and the divisas factor per method, to show Zelle/USDT prices (the quote is what charges). */
    pricingToday: () => run<PricingToday>(rpc('pricing_today')),
    /** Support contact the operator sets in the panel (public setting); null when it is not configured. */
    support: async () => {
      const row = await run<{ value: SupportContact } | null>(from('app_settings').select('value').eq('key', 'support').maybeSingle());
      return row?.value ?? null;
    },
    storeProfile: (slug: string) => run<StoreProfile | null>(rpc('store_profile', { p_slug: slug })),
    reviews: (productId: string, limit = 10, offset = 0) =>
      run<ProductReviews>(rpc('product_reviews', { p_product_id: productId, p_limit: limit, p_offset: offset })),
    /** Recommendation impressions (batched) and clicks per slot, used to measure ranking changes. Best effort. */
    trackRecommendation: (slot: string, kind: 'impression' | 'click', productIds: string[]) =>
      run<void>(rpc('track_recommendation', { p_slot: slot, p_kind: kind, p_product_ids: productIds })).catch(() => undefined),
  };

  const questions = {
    /** Public answered questions plus the current actor's authorized pending/hidden rows. */
    list: (productId: string, limit = 10, offset = 0) =>
      run<ProductQuestions>(rpc('product_questions', { p_product_id: productId, p_limit: limit, p_offset: offset })),
    ask: (productId: string, body: string) =>
      run<ProductQuestion>(rpc('ask_question', { p_product_id: productId, p_body: body })),
    answer: (questionId: string, body: string) =>
      run<ProductQuestion>(rpc('answer_question', { p_question_id: questionId, p_body: body })),
    moderate: (questionId: string, hide: boolean, reason?: string) =>
      run<ProductQuestion>(rpc('moderate_question', { p_question_id: questionId, p_hide: hide, p_reason: reason ?? null })),
    /** Requires store membership or platform administration; never a client-side visibility filter. */
    storeInbox: (storeId: string, status: QuestionInboxFilter = 'pending', limit = 20, offset = 0) =>
      run<ProductQuestions>(rpc('store_questions', { p_store_id: storeId, p_status: status, p_limit: limit, p_offset: offset })),
  };

  const reviews = {
    /** Reviews the signed-in buyer wrote for the given order items (own rows are readable under RLS). */
    mine: async (orderItemIds: string[]) => {
      const ratings: MyReview[] = [];
      const unique = Array.from(new Set(orderItemIds));
      for (let offset=0;offset<unique.length;offset+=50) {
        const ids=unique.slice(offset,offset+50);
        const rows=await run<MyReview[]>(from('reviews').select('id, order_item_id, rating, body, status, created_at, updated_at').in('order_item_id', ids));
        ratings.push(...rows.filter(row=>ids.includes(row.order_item_id)));
      }
      return ratings;
    },
    /** The signed-in buyer's delivered purchases of a product: what they can rate from its page. */
    deliveredItems: async (buyerId: string, productId: string) => {
      const all: OrderItem[] = [];
      const seen = new Set<string>();
      for (;;) {
        const batch = await run<OrderItem[]>(
          from('order_items')
            .select('*, orders!inner(buyer_id), fulfillments!inner(status)')
            .eq('product_id', productId)
            .eq('orders.buyer_id', buyerId)
            .eq('fulfillments.status', 'delivered')
            .order('id')
            .range(all.length, all.length + 49),
        );
        for (const item of batch) {
          if (seen.has(item.id) || item.product_id !== productId) throw new Error('Actualiza tus compras para continuar.');
          seen.add(item.id);
          all.push(item);
        }
        if (batch.length < 50) return all;
      }
    },
    submit: (orderItemId: string, rating: number, body?: string | null) =>
      run<MyReview>(rpc('submit_review', { p_order_item_id: orderItemId, p_rating: rating, p_body: body ?? null })),
    reply: (reviewId: string, body: string) => run<unknown>(rpc('reply_review', { p_review_id: reviewId, p_body: body })),
    moderate: (reviewId: string, hide: boolean, reason?: string) =>
      run<unknown>(rpc('moderate_review', { p_review_id: reviewId, p_hide: hide, p_reason: reason ?? null })),
  };

  const cart = {
    summaryReviewed: (addressId?: string | null) => run<CheckoutSummary>(rpc('cart_summary_reviewed', { p_address_id: addressId ?? null })).then(checkedCartSummary),
    /** Terminal server cancellation; never discard a local reservation before this is confirmed. */
    cancelIntent: (intent: CartCancelInput, idempotencyKey: string) =>
      run<CartIntentCancellation>(rpc('cart_cancel_intent', { p_operation: intent.operation, p_payload: intent.payload, p_idempotency_key: idempotencyKey }))
        .then(receipt => cartCancellationReceipt(intent, receipt)),
    addWithIntent: (variantId: string, quantity: number, idempotencyKey: string) =>
      run<CartIntentResult>(
        rpc('cart_add_intent', { p_variant_id: variantId, p_quantity: quantity, p_idempotency_key: idempotencyKey }),
      ).then(receipt => cartAdditionReceipt(variantId, receipt)),
    mergeWithIntent: (lines: { variant_id: string; quantity: number }[], idempotencyKey: string) =>
      run<CartMergeIntentResult>(rpc('cart_merge_intent', { p_lines: lines, p_idempotency_key: idempotencyKey }))
        .then(receipt => cartMergeReceipt(lines.length, receipt)),
    add: (variantId: string, quantity = 1) => run<unknown>(rpc('cart_add', { p_variant_id: variantId, p_quantity: quantity })),
    setQuantity: (variantId: string, quantity: number) =>
      run<unknown>(rpc('cart_set_quantity', { p_variant_id: variantId, p_quantity: quantity })),
    /** Merges a guest cart (kept on device) into the account after sign in. */
    merge: (lines: { variant_id: string; quantity: number }[]) => run<unknown>(rpc('cart_merge', { p_lines: lines })),
    summary: (addressId?: string | null) => run<CheckoutSummary>(rpc('cart_summary', { p_address_id: addressId ?? null })),
  };

  const checkout = {
    previewReviewed: (addressId: string | null, shipping: ShippingSelection, planCode: string | null) =>
      run<ReviewedCheckoutSummary>(
        rpc('checkout_preview_reviewed', { p_address_id: addressId, p_shipping: shipping, p_plan_code: planCode }),
      ),
    placeOrderReviewed: (
      addressId: string,
      shipping: ShippingSelection,
      planCode: string,
      idempotencyKey: string,
      reviewToken: string,
    ) =>
      run<PlaceOrderResult>(
        rpc('place_order_reviewed', {
          p_address_id: addressId,
          p_shipping: shipping,
          p_plan_code: planCode,
          p_idempotency_key: idempotencyKey,
          p_review_token: reviewToken,
        }),
      ),
    preview: (addressId: string | null, shipping: ShippingSelection, planCode: string | null) =>
      run<CheckoutSummary>(rpc('checkout_preview', { p_address_id: addressId, p_shipping: shipping, p_plan_code: planCode })),
    placeOrder: (addressId: string, shipping: ShippingSelection, planCode: string, idempotencyKey: string) =>
      run<PlaceOrderResult>(
        rpc('place_order', { p_address_id: addressId, p_shipping: shipping, p_plan_code: planCode, p_idempotency_key: idempotencyKey }),
      ),
    /** Recover this buyer's exact checkout attempt after an interrupted response, including for admin buyers. */
    placedOrder: (buyerId: string, idempotencyKey: string) =>
      run<Pick<Order, 'id' | 'number'> | null>(
        from('orders').select('id, number').eq('buyer_id', buyerId).eq('idempotency_key', idempotencyKey).maybeSingle(),
      ),
  };

  const payments = {
    methods: () => run<PaymentMethod[]>(from('payment_methods').select('*').eq('enabled', true).order('sort')),
    quote: (orderId: string, methodCode: string, obligationIds?: string[]) =>
      run<PaymentQuote>(
        rpc('create_payment_quote', { p_order_id: orderId, p_method_code: methodCode, p_obligation_ids: obligationIds ?? null }),
      ),
    submit: (i: SubmitPaymentInput) =>
      run<SubmitPaymentResult>(
        rpc('submit_payment', {
          p_quote_id: i.quoteId,
          p_reference: i.reference ?? null,
          p_proof_path: i.proofPath ?? null,
          p_payer: i.payer ?? {},
          p_idempotency_key: i.idempotencyKey,
        }),
      ),
    /**
     * Online methods (Binance Pay, PayPal): the `payments-start` edge function creates the provider order with
     * server-held credentials and returns where to pay. The payment is confirmed only by the provider's signed
     * webhook, never by the app.
     */
    startOnline: async (quoteId: string, idempotencyKey: string): Promise<StartOnlineResult> => {
      const { data, error } = await client.functions.invoke<StartOnlineResult>('payments-start', { body: { quoteId, idempotencyKey } });
      if (!error && data) return data;
      let body: { error?: string; message?: string } | null = null;
      try {
        body = await (error as { context?: Response } | null)?.context?.json();
      } catch {
        body = null;
      }
      throw new ApiError({
        code: body?.error ?? 'network',
        message: body?.message ?? 'No pudimos iniciar el pago en línea. Revisa tu conexión e intenta de nuevo.',
        cause: error,
      });
    },
    /** Gives up on an online attempt that was never completed, so the buyer can pay another way. */
    cancelOnline: (paymentId: string) => run<null>(rpc('cancel_provider_payment', { p_payment_id: paymentId })),
    /** Uploads a payment proof to the private bucket under the user's own folder and returns its path. */
    uploadProof: async (userId: string, file: Blob | ArrayBuffer | Uint8Array, contentType: string, ext = 'jpg') => {
      const path = `${userId}/${newIdempotencyKey('proof')}.${ext}`;
      const { error } = await client.storage.from('payment-proofs').upload(path, file as Blob, { contentType, upsert: false });
      if (error) throw new ApiError(toAppError(error));
      return path;
    },
  };

  const orders = {
    /** Buyer views must also filter by owner: an administrator's RLS permits broader reads. */
    list: (buyerId?: string) => {
      // Only the buyer list needs the pending-review indicator. Never request references or receipt data here.
      const query = from('orders').select(buyerId
        ? '*, order_items(title, image_path, quantity), payments(status)'
        : '*, order_items(title, image_path, quantity)').order('placed_at', { ascending: false });
      return run<(Order & { order_items: { title: string; image_path: string | null; quantity: number }[]; payments?: { status: string }[] })[]>(
        buyerId ? query.eq('buyer_id', buyerId) : query,
      ).then((rows) => buyerId ? rows.filter((row) => row.buyer_id === buyerId) : rows);
    },
    /** Explicit buyer scope also protects the buyer UI of an administrator. */
    detail: (id: string, buyerId?: string) => {
      let query = from('orders')
        .select('*, order_items(*), fulfillments(*, fulfillment_events(*)), payment_obligations(*), payments(*)')
        .eq('id', id);
      if (buyerId) query = query.eq('buyer_id', buyerId);
      return run<OrderDetail | null>(query
        .order('seq', { referencedTable: 'payment_obligations' })
        .order('seq', { referencedTable: 'fulfillments' })
        .order('created_at', { referencedTable: 'payments', ascending: false }).maybeSingle())
        .then((row) => row?.id === id && (!buyerId || row.buyer_id === buyerId) ? row : null);
    },
    steps: () => run<FulfillmentStep[]>(from('fulfillment_steps').select('*').order('flow').order('seq')),
    cancel: (id: string, reason: string) => run<void>(rpc('cancel_order', { p_order_id: id, p_reason: reason })),
  };

  const readAddresses = (buyerId?: string) => {
    let query = from('addresses').select('*');
    if (buyerId) query = query.eq('user_id', buyerId);
    return run<Address[]>(query.order('is_default', { ascending: false }).order('created_at'));
  };

  async function productCardsByIds(productIds: string[]): Promise<ProductCard[]> {
    const ids = [...new Set(productIds)], cards: ProductCard[] = [];
    for (let i = 0; i < ids.length; i += 100)
      cards.push(...await run<ProductCard[]>(from('product_cards').select('*').in('id', ids.slice(i, i + 100))));
    const order = new Map(ids.map((id, i) => [id, i]));
    return cards.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }
  const favoriteCards = (favs: { product_id: string; created_at: string }[]) => productCardsByIds(favs.map(f => f.product_id));

  const account = {
    googleRecoveryStatus: () => run<{ allow_after: string; other_sessions_open: boolean } | null>(rpc('my_google_link_recovery_status')),
    profile: (userId: string) => run<Profile | null>(from('profiles').select('*').eq('id', userId).maybeSingle()),
    updateProfile: (userId: string, patch: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferences' | 'personalization_enabled' | 'marketing_opt_in'>>) =>
      run<Profile>(from('profiles').update(patch).eq('id', userId).select().single()),
    changePreference: (userId: string, version: string, patch: Partial<Pick<Profile, 'preferences' | 'personalization_enabled' | 'marketing_opt_in'>>) =>
      run<Profile | null>(from('profiles').update(patch).eq('id', userId).eq('updated_at', version).select().maybeSingle()),
    pendingDeletion: (userId: string) =>
      run<{ status: 'requested' | 'in_review' } | null>(from('account_deletion_requests').select('status')
        .eq('user_id', userId).in('status', ['requested', 'in_review']).limit(1).maybeSingle()),
    /** Uploads a profile photo to the private avatars bucket, in the user's own folder, and returns its path. */
    uploadAvatar: async (userId: string, file: Blob | ArrayBuffer | Uint8Array, contentType: string, ext = 'jpg') => {
      const path = `${userId}/${newIdempotencyKey('avatar')}.${ext}`;
      const { error } = await client.storage.from('avatars').upload(path, file as Blob, { contentType, upsert: false });
      if (error) throw new ApiError(toAppError(error));
      return path;
    },
    /** Points the profile at a photo (null: back to the initials) and then removes the previous file, best effort. */
    setAvatar: async (userId: string, path: string | null, previous?: string | null) => {
      let update = from('profiles').update({ avatar_path: path }).eq('id', userId);
      if (previous !== undefined) update = previous === null ? update.is('avatar_path', null) : update.eq('avatar_path', previous);
      const profile = await run<Profile>(update.select().single());
      if (previous && previous !== path && profile?.id === userId && profile.avatar_path === path && previous.startsWith(userId + '/')) {
        await client.storage.from('avatars').remove([previous]).catch(() => undefined);
      }
      return profile;
    },
    /** Removes an uploaded photo that never made it to the profile (the save failed halfway). */
    discardAvatar: async (path: string) => {
      await client.storage.from('avatars').remove([path]);
    },
    /** Short-lived link to the user's own photo (the bucket is private). */
    avatarUrl: async (path: string) => {
      const { data, error } = await client.storage.from('avatars').createSignedUrl(path, 3600);
      if (error) throw new ApiError(toAppError(error));
      return data.signedUrl;
    },
    // Keep the no-argument callback compatible with existing React Query consumers.
    addresses: () => readAddresses(),
    addressesForBuyer: (buyerId: string) => readAddresses(buyerId),
    saveAddress: (a: Partial<Address> & { user_id: string }) =>
      a.id
        ? run<Address>(from('addresses').update(a).eq('id', a.id).select().single())
        : run<Address>(from('addresses').insert(a).select().single()),
    // The user may have changed the address in a different tab. Match the buyer, row and
    // version in the write itself. Reuse one insert id until the editor has closed.
    saveBuyerAddress: async (buyer: string, id: string, input: AddressInput, previous?: Address) => {
      const changed = () => new Error('Esta dirección cambió. Vuelve a la lista y revisa la versión actual.');
      if (!buyer || !id || (previous && (!previous.updated_at || previous.id !== id || previous.user_id !== buyer)))
        throw changed();
      const v = addressSchema.parse(input);
      const values = {
        label: v.label,
        recipient: v.recipient,
        phone: v.phone,
        region_code: v.region_code,
        city: v.city,
        line1: v.line1,
        municipality: v.municipality || null,
        reference: v.reference || null,
        id_document: v.id_document?.toUpperCase() || null,
        is_default: previous?.is_default || !!v.is_default,
      };
      try {
        const row = await run<Address | null>(
          previous
            ? client
                .from('addresses')
                .update(values)
                .eq('user_id', buyer)
                .eq('id', id)
                .eq('updated_at', previous.updated_at)
                .select()
                .maybeSingle()
            : client
                .from('addresses')
                .insert({ id, user_id: buyer, country_code: 'VE', ...values })
                .select()
                .single(),
        );
        if (row && row.id === id && row.user_id === buyer) return row;
      } catch {
        // A network failure can occur after commit. Read only our own key and never replay the write.
        const latest = await run<Address | null>(
          client.from('addresses').select('*').eq('user_id', buyer).eq('id', id).maybeSingle(),
        ).catch(() => {
          throw new Error(
            'No pudimos confirmar el guardado. Tus datos siguen aquí. Revisa la lista al recuperar la conexión.',
          );
        });
        if (
          latest &&
          latest.id === id &&
          latest.user_id === buyer &&
          (Object.keys(values) as (keyof typeof values)[]).every(
            (k) =>
              latest[k] === values[k] || (!previous && k === 'is_default' && !values.is_default && latest.is_default),
          )
        )
          return latest;
        if ((!latest && !previous) || (previous && latest?.updated_at === previous.updated_at))
          throw new Error('No pudimos guardar la dirección. Revisa tus datos e inténtalo de nuevo.');
      }
      throw changed();
    },
    removeBuyerAddress: async (buyer: string, previous: Address) => {
      if (!buyer || previous.user_id !== buyer || !previous.updated_at || !previous.id)
        throw new Error('Vuelve a abrir tu dirección.');
      const deleted = await run<{ id: string } | null>(
        client
          .from('addresses')
          .delete()
          .eq('id', previous.id)
          .eq('user_id', buyer)
          .eq('updated_at', previous.updated_at)
          .select('id')
          .maybeSingle(),
      ).catch(() => {
        throw new Error('No pudimos confirmar la eliminación. Consulta tus direcciones antes de repetirla.');
      });
      if (deleted?.id !== previous.id)
        throw new Error('Esta dirección cambió. Vuelve a la lista y revisa la versión actual.');
    },
    deleteAddress: (id: string) => run<void>(from('addresses').delete().eq('id', id)),
    regions: (country = 'VE') => run<Region[]>(from('regions').select('*').eq('country_code', country).order('sort')),
    /** Known cities of a state, capital first, to suggest while typing (any city can still be written). */
    cities: (regionCode: string, country = 'VE') =>
      run<City[]>(from('cities').select('*').eq('country_code', country).eq('region_code', regionCode).order('is_capital', { ascending: false }).order('name')),
    favorites: () =>
      run<{ product_id: string; created_at: string }[]>(from('favorites').select('product_id, created_at').order('created_at', { ascending: false })),
    favoritesForBuyer: (userId: string) => favoriteEntries((fromRow,toRow)=>run<FavoriteEntry[]>(
      from('favorites').select('product_id, created_at').eq('user_id', userId)
        .order('created_at', { ascending: false }).order('product_id').range(fromRow,toRow))),
    favoriteProducts: async () => favoriteCards(await account.favorites()),
    favoriteProductsForBuyer: async (userId: string) => favoriteCards(await account.favoritesForBuyer(userId)),
    /** A durable receipt prevents an uncertain guest import from reapplying after a later unfavorite. */
    mergeFavoritesWithIntent: (productIds: string[], idempotencyKey: string) =>
      run<FavoriteMergeIntentResult>(rpc('favorites_merge_intent', { p_product_ids: productIds, p_idempotency_key: idempotencyKey }))
        .then(receipt => favoritesMergeReceipt(productIds, receipt)),
    setFavorite: async (userId: string, productId: string, on: boolean) => {
      if (on) await run(from('favorites').upsert({ user_id: userId, product_id: productId }, { ignoreDuplicates: true }));
      else await run(from('favorites').delete().eq('user_id', userId).eq('product_id', productId));
      if (on) void catalog.track('favorite', { productId });
    },
    followsStore: async (userId: string, storeId: string) => {
      const rows = await run<{ store_id: string }[]>(
        from('store_follows').select('store_id').eq('user_id', userId).eq('store_id', storeId),
      );
      return rows.length > 0;
    },
    setStoreFollow: async (userId: string, storeId: string, on: boolean) => {
      if (on) await run(from('store_follows').upsert({ user_id: userId, store_id: storeId }, { ignoreDuplicates: true }));
      else await run(from('store_follows').delete().eq('user_id', userId).eq('store_id', storeId));
    },
    setStockAlert: async (userId: string, productId: string, on: boolean) => {
      if (on) await run(from('stock_alerts').upsert({ user_id: userId, product_id: productId }, { ignoreDuplicates: true }));
      else await run(from('stock_alerts').delete().eq('user_id', userId).eq('product_id', productId));
    },
    notifications: (limit = 50) =>
      run<Notification[]>(from('notifications').select('*').order('created_at', { ascending: false }).limit(limit)),
    /** Inbox is paginated and explicitly owned, even when a privileged account buys. Keep notifications() compatible. */
    notificationPage: async (userId: string, offset = 0, limit = 50) => {
      const size = Math.max(1, Math.min(100, Math.trunc(limit)));
      const start = Math.max(0, Math.trunc(offset));
      const rows = await run<Notification[]>(from('notifications').select('*').eq('user_id', userId)
        .order('created_at', { ascending: false }).order('id', { ascending: false }).range(start, start + size));
      return { items: rows.slice(0, size), hasMore: rows.length > size };
    },
    /** Exact unread total, independent of the currently loaded page. No message bodies downloaded. */
    notificationUnreadCount: (userId: string) => run<number>(from('notifications')
      .select('id', { count: 'exact', head: true }).eq('user_id', userId).is('read_at', null)
      .then(({ count, error }: { count: number | null; error: unknown }) => ({ data: count ?? 0, error }))),
    markNotificationsRead: (ids?: string[]) => run<number>(rpc('mark_notifications_read', { p_ids: ids ?? null })),
    registerPushToken: (token: string, platform: 'ios' | 'android' | 'web') =>
      run<void>(rpc('register_push_token', { p_token: token, p_platform: platform })),
    unregisterPushToken: (token: string) => run<void>(from('push_tokens').delete().eq('token', token)),
    clearActivity: () => run<void>(rpc('clear_my_activity')),
    requestDeletion: (reason?: string) => run<string>(rpc('request_account_deletion', { p_reason: reason ?? null })),
    roles: (userId: string) => run<{ role: string }[]>(from('user_roles').select('role').eq('user_id', userId)),
    stores: (userId: string) =>
      run<{ role: string; stores: Store }[]>(from('store_members').select('role, stores(*)').eq('user_id', userId)),
  };

  const claims = {
    list: () => run<Claim[]>(from('claims').select('*').order('created_at', { ascending: false })),
    forFulfillment: (fulfillmentId: string) =>
      run<ClaimWithContext[]>(
        from('claims').select('*, stores(name), orders(number)').eq('fulfillment_id', fulfillmentId).order('created_at', { ascending: false }),
      ),
    /** Hours a store has to answer before the buyer may escalate (public setting). */
    responseHours: async () => {
      const row = await run<{ value: unknown } | null>(from('app_settings').select('value').eq('key', 'claims.seller_response_hours').maybeSingle());
      return Number(row?.value ?? 48);
    },
    messages: (claimId: string) =>
      run<ClaimMessage[]>(from('claim_messages').select('*').eq('claim_id', claimId).order('created_at')),
    open: (fulfillmentId: string, reason: Claim['reason'], description: string) =>
      run<string>(rpc('open_claim', { p_fulfillment_id: fulfillmentId, p_reason: reason, p_description: description })),
    post: (claimId: string, body: string) => run<void>(rpc('post_claim_message', { p_claim_id: claimId, p_body: body })),
    escalate: (claimId: string) => run<void>(rpc('escalate_claim', { p_claim_id: claimId })),
  };

  const seller = {
    setCondition: (storeId: string, productId: string, condition: ProductCondition | null, expectedUpdatedAt: string) =>
      run<CatalogConditionResult>(
        rpc('catalog_set_condition', {
          p_store_id: storeId,
          p_product_id: productId,
          p_condition: condition,
          p_expected_updated_at: expectedUpdatedAt,
        }),
      ),
    setVariantMedia: (
      storeId: string,
      productId: string,
      variantId: string,
      imageIds: string[],
      expectedUpdatedAt: string,
    ) =>
      run<CatalogMediaResult>(
        rpc('catalog_set_variant_media', {
          p_store_id: storeId,
          p_product_id: productId,
          p_variant_id: variantId,
          p_image_ids: imageIds,
          p_expected_updated_at: expectedUpdatedAt,
        }),
      ),
    ordersReady: async () => {
      try { return await run<boolean>(rpc('seller_orders_ready')); }
      catch (e) { if (e instanceof ApiError && e.code === 'PGRST202') return false; throw e; }
    },
    fulfillment: (storeId: string, fulfillmentId: string) => run<SellerFulfillment | null>(rpc('seller_fulfillment_detail', { p_store_id: storeId, p_fulfillment_id: fulfillmentId })),
    editorReady: async () => {
      try { return await run<boolean>(rpc('seller_editor_ready')); }
      catch (e) { if (e instanceof ApiError && e.code === 'PGRST202') return false; throw e; }
    },
    /** One server snapshot for the draft, costs and revision. Existing products only. */
    productReviewed: (storeId: string, productId: string) =>
      run<SellerProductReview | null>(
        rpc('seller_product_editor_reviewed', { p_store_id: storeId, p_product_id: productId }),
      ),
    /** Retry the same payload/key after response loss; never refresh a revision and replay an old draft. */
    saveProductReviewed: (
      storeId: string,
      productId: string,
      expectedRevision: string,
      idempotencyKey: string,
      changes: SellerProductChanges = {},
    ) => {
      if (!sellerNumericChangesSchema.safeParse(changes).success)
        throw new ApiError(toAppError({ hint: 'invalid_input' }));
      return run<SellerProductSaveResult>(
        rpc('seller_save_product_reviewed', {
          p_store_id: storeId,
          p_product_id: productId,
          p_expected_revision: expectedRevision,
          p_idempotency_key: idempotencyKey,
          p_fields: changes.fields ?? {},
          p_variants: changes.variants ?? [],
          p_images: changes.images ?? [],
          p_costs: changes.costs ?? null,
          p_variant_costs: changes.variantCosts ?? [],
        }),
      );
    },
    product: (storeId: string, productId: string) => run<SellerEditableProduct>(from('products')
      .select('*, product_images(id,path,sort), product_variants(id,title,sku,price_usd,stock,active,sort), moderation_events(id,to_status,note,automatic,created_at)')
      .eq('id', productId).eq('store_id', storeId).single()),
    saveProduct: (storeId: string, productId: string, input: SellerProductInput) => run<string>(rpc('seller_save_product', {
      p_store_id: storeId, p_product_id: productId, p_fields: input.fields, p_variants: input.variants,
      p_images: input.images, p_costs: input.costs ?? null, p_variant_costs: input.variantCosts ?? [],
    })),
    updateStore: (storeId: string, fields: SellerStoreInput) =>
      run<Store>(from('stores').update(fields).eq('id', storeId).select('*').single()),
    updateStoreIfUnchanged: (storeId: string, version: string, fields: Partial<SellerStoreInput>) =>
      run<Store | null>(from('stores').update(fields).eq('id', storeId).eq('updated_at', version).select('*').maybeSingle()),
    // New immutable paths: the existing Storage policy grants INSERT, not UPDATE or DELETE.
    uploadImage: async (bucket: 'stores' | 'catalog', path: string, bytes: ArrayBuffer, contentType: string) => {
      const { error } = await client.storage.from(bucket).upload(path, bytes, { contentType, upsert: false });
      if (error) throw new ApiError(toAppError(error));
      return path;
    },
    /** Cost structure and price breakdown of a product of the store (docs/PRECIOS.md). */
    productPricing: (productId: string) => run<ProductPricing>(rpc('product_pricing', { p_product_id: productId })),
    setProductCosts: (productId: string, costs: Partial<Omit<ProductCosts, 'product_id' | 'updated_at'>>, variantCosts: { variant_id: string; cost_usd: number | null }[]) =>
      run<ProductPricing>(rpc('set_product_costs', { p_product_id: productId, p_costs: costs as never, p_variant_costs: variantCosts as never })),
    dashboard: (storeId: string) => run<SellerDashboard>(rpc('seller_dashboard', { p_store_id: storeId })),
    products: (storeId: string, offset = 0, limit = 30, filter: { title?: string; status?: SellerProduct['moderation_status'] } = {}) => {
      let query = from('products')
        .select('id, store_id, title, base_price_usd, availability, moderation_status, moderation_note, is_demo, product_images(path, sort)')
        .eq('store_id', storeId);
      const title = filter.title?.trim();
      if (title) query = query.ilike('title', '%' + title.replace(/[\\%_]/g, (value) => '\\' + value) + '%');
      if (filter.status) query = query.eq('moderation_status', filter.status);
      return run<SellerProduct[]>(query.order('created_at', { ascending: false }).order('id').range(offset, offset + limit - 1));
    },
    fulfillments: (storeId: string, scope: 'open' | 'done' = 'open') =>
      run<SellerFulfillment[]>(rpc('seller_fulfillments', { p_store_id: storeId, p_scope: scope })),
    balance: (storeId: string) => run<Record<string, number>>(rpc('seller_balance', { p_store_id: storeId })),
    advance: (fulfillmentId: string, step: string, opts: { note?: string; tracking?: string; carrier?: string } = {}) =>
      run<unknown>(
        rpc('advance_fulfillment', {
          p_fulfillment_id: fulfillmentId,
          p_step: step,
          p_note: opts.note ?? null,
          p_tracking: opts.tracking ?? null,
          p_carrier: opts.carrier ?? null,
        }),
      ),
  };

  const admin = {
    dashboard: () => run<Record<string, any>>(rpc('admin_dashboard')),
    pushHealth: () => run<PushHealth>(rpc('push_health')),
    reviewPayment: async (paymentId: string, approve: boolean, opts: { amountReceived?: number; reason?: string } = {}) => {
      // JSON turns NaN and Infinity into null. The RPC reserves null for a full payment.
      const amount = opts.amountReceived;
      if (Object.hasOwn(opts, 'amountReceived') && (
        !approve || typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 ||
        !Number.isSafeInteger(Math.round(amount * 100)) || Math.round(amount * 100) / 100 !== amount
      )) throw new Error('Revisa el monto recibido. Usa un valor mayor que cero y hasta dos decimales.');
      return run<{ status: 'confirmed' | 'rejected'; usd_recognized?: number }>(
        rpc('review_payment', {
          p_payment_id: paymentId,
          p_approve: approve,
          p_amount_received: amount ?? null,
          p_reason: opts.reason ?? null,
        }),
      );
    },
    pendingPayments: () =>
      run<(Payment & { orders: Pick<Order, 'number' | 'total_usd' | 'paid_usd'> })[]>(
        from('payments').select('*, orders(number, total_usd, paid_usd)').eq('status', 'pending_verification').order('created_at'),
      ),
    moderate: (productId: string, status: 'published' | 'in_review' | 'rejected' | 'suspended' | 'pending', note?: string) =>
      run<void>(rpc('moderate_product', { p_product_id: productId, p_status: status, p_note: note ?? null })),
    setManualRate: async (pair: string, rate: number, validMinutes: number, note: string) => {
      // Null is reserved for removal. Invalid numbers must never reach JSON serialization.
      const units = Math.round(rate * 1e8);
      if (!Number.isFinite(rate) || rate <= 0 || !Number.isSafeInteger(units) || units / 1e8 !== rate)
        throw new Error('Indica una tasa mayor que cero con hasta ocho decimales.');
      if (!Number.isInteger(validMinutes) || validMinutes < 5 || validMinutes > 2147483647)
        throw new Error('Usa una vigencia válida en minutos.');
      if (!note.trim()) throw new Error('Escribe el motivo de la tasa manual.');
      return run<unknown>(
        rpc('set_manual_rate', { p_pair: pair, p_rate: rate, p_valid_minutes: validMinutes, p_note: note.trim() }),
      );
    },
    clearManualRate: (pair: string) =>
      run<unknown>(rpc('set_manual_rate', { p_pair: pair, p_rate: null, p_valid_minutes: 5, p_note: 'Tasa manual retirada' })),
    refundItem: (orderItemId: string, quantity: number, reason: string, restock = false) =>
      run<{ refunded_usd: number; refund_due_usd: number }>(
        rpc('refund_item', { p_order_item_id: orderItemId, p_quantity: quantity, p_reason: reason, p_restock: restock }),
      ),
    resolveClaim: (claimId: string, status: 'resolved' | 'rejected', resolution: string) =>
      run<void>(rpc('resolve_claim', { p_claim_id: claimId, p_status: status, p_resolution: resolution })),
    createPayout: (storeId: string, amount: number, notes?: string) =>
      run<string>(rpc('create_payout', { p_store_id: storeId, p_amount: amount, p_notes: notes ?? null })),
    markPayoutPaid: (payoutId: string, method: string, reference: string) =>
      run<void>(rpc('mark_payout_paid', { p_payout_id: payoutId, p_method: method, p_reference: reference })),
    /** Takes the day's gap now from the rates in force and reprices the products that follow their cost. */
    takePricingSnapshot: (note?: string) => run<PricingSnapshot & { repriced: number }>(rpc('take_pricing_snapshot', { p_note: note ?? null })),
    pricingSnapshots: (limit = 10) => run<PricingSnapshot[]>(from('pricing_snapshots').select('*').order('taken_at', { ascending: false }).limit(limit)),
    recommendationMetrics: (days = 14) => run<RecommendationMetrics>(rpc('recommendation_metrics', { p_days: days })),
    updateBatch: (batchId: string, step: string, note?: string) =>
      run<{ updated: number; skipped: { fulfillment_id: string; reason: string }[] }>(
        rpc('update_cargo_batch', { p_batch_id: batchId, p_step: step, p_note: note ?? null }),
      ),
  };

  const ugc = createUgcApi(<T>(name: string, args?: Record<string, unknown>) => run<T>(rpc(name, args)));
  const claimUgc = createClaimUgcApi(<T>(name: string, args?: Record<string, unknown>) => run<T>(rpc(name, args)));
  return { client, catalog, cart, checkout, payments, orders, account, claims, seller, admin, reviews, questions, ugc, claimUgc };
}

export type Api = ReturnType<typeof createApi>;
