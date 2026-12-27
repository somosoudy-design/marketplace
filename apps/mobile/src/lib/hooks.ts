import { setSavedProduct, favoriteState, type FavoriteEntry, changeCartQuantity, type ProductDetail, type ProductVariant, type SearchParams } from '@kora/api';
import { useInfiniteQuery, useIsMutating, useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useAuth } from './auth';
import { guestCart, type GuestLine } from './guest-cart';
import { guestFavorites, guestFavoritesKey, pendingFavoritesKey } from './guest-favorites';
import { useGuestState } from './guest-state';
import { qk } from './query';
import { api, supabase } from './supabase';
import { captureActorApi, assertCurrentActor, ActorChangedError } from './actor-api';
import { addAccountCart } from './operation-intents';
import { sanitizeUgcNoticeData } from '@kora/api';
import { resolveProductSelection } from '@kora/core';

export const useHome = () => {
  const { user, ready } = useAuth();
  const actor = user?.id;
  return useQuery({
    queryKey: [...qk.home, actor ?? 'guest'], enabled: ready,
    queryFn: async () => {
      if (!actor) {
        const home = await api.catalog.home();
        const { data, error } = await supabase.auth.getSession();
        if (error || data.session?.user || home?.personalized || home?.recently_viewed?.length) throw new ActorChangedError();
        return home;
      }
      const bound = await captureActorApi(actor);
      const home = await bound.api.catalog.home();
      await bound.assertCurrent();
      return home;
    },
  });
};
export const useCategories = () => useQuery({ queryKey: qk.categories, queryFn: api.catalog.categories, staleTime: 10 * 60_000 });
export const useProduct = (id: string | undefined) =>
  useQuery({ queryKey: qk.product(id ?? ''), queryFn: () => api.catalog.product(id!), enabled: !!id });

/** Reference USD/VES rate for showing bolívar equivalents. Returns null when no fresh rate exists. */
/** Current USD/VES reference rate, or null when none is valid. `demo` marks the development rate. */
/** Today's USD/VES rate with its source and age, for the rate details sheet. */
export function useRateStatus() {
  return useQuery({ queryKey: qk.rate, queryFn: () => api.catalog.rate('USD/VES'), staleTime: 5 * 60_000 });
}

export function useVesRate(): { rate: number; demo: boolean } | null {
  const q = useRateStatus();
  return q.data && q.data.available ? { rate: Number(q.data.rate), demo: q.data.source === 'demo' } : null;
}

/**
 * The day's gap for showing what Zelle/USDT pay (docs/PRECIOS.md): `factor(code)` turns BCV dollars into the method's
 * currency; `best` is the most conservative factor among the enabled divisas methods, for a single "en divisas"
 * price. Null when no gap is in force: then nothing special is shown, exactly when the server stops quoting it.
 * Display only; the quote is what charges. Never persisted offline (qk.pricing is not in PERSISTED).
 */
export function useDivisas(): { best: number; label: string; gapPct: number; factor: (code: string) => number | null } | null {
  const q = useQuery({ queryKey: qk.pricing, queryFn: api.catalog.pricingToday, staleTime: 5 * 60_000 });
  return useMemo(() => {
    const d = q.data;
    if (!d?.available || !d.methods.length) return null;
    const byCode = new Map(d.methods.map((m) => [m.code, Number(m.factor)]));
    const names = [...new Set(d.methods.map((m) => DIVISAS_SHORT[m.code] ?? m.name))];
    const label = names.length > 1 ? `${names.slice(0, -1).join(', ')} o ${names.at(-1)}` : names[0]!;
    return { best: Math.max(...byCode.values()), label, gapPct: Number(d.snapshot.gap_pct), factor: (code: string) => byCode.get(code) ?? null };
  }, [q.data]);
}
const DIVISAS_SHORT: Record<string, string> = { zelle: 'Zelle', usdt_trc20: 'USDT', binance_pay: 'Binance Pay', paypal: 'PayPal', efectivo_usd: 'efectivo' };

const PAGE = 20;
export function useSearch(params: Omit<SearchParams, 'limit' | 'offset'>) {
  return useInfiniteQuery({
    queryKey: [...qk.search(params), 'with-next'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => api.catalog.search({ ...params, limit: PAGE + 1, offset: pageParam }),
    getNextPageParam: (last, all) => (last.length > PAGE ? all.length * PAGE : undefined),
    select: data => ({...data, pages: data.pages.map(page => page.slice(0, PAGE))}),
  });
}

// ---------- cart (server cart for accounts, device cart for visitors) ----------
const guestCartKey = ['guest-cart'] as const;
export const useGuestCartState = () => useGuestState(guestCartKey, guestCart);
export const useGuestFavoritesState = () => useGuestState(guestFavoritesKey, guestFavorites);
/** Keep count/badge consumers compatible; screens use the explicit hydration/error state. */
export function useGuestCart(): GuestLine[] { return useGuestCartState().data; }

export function useCart(addressId?: string | null) {
  const { user, cartSyncing } = useAuth();
  return useQuery({ queryKey: ['cart',user?.id,addressId??null], queryFn: async () => { const bound=await captureActorApi(user!.id);const result=await bound.api.cart.summaryReviewed(addressId);await bound.assertCurrent();return result; }, enabled: !!user && !cartSyncing });
}

export function useCartCount(): number {
  const { user } = useAuth();
  const guest = useGuestCart();
  const cart = useCart();
  if (!user) return guest.reduce((s, l) => s + l.quantity, 0);
  return cart.data?.groups.reduce((s, g) => s + g.lines.reduce((a, l) => a + l.quantity, 0), 0) ?? 0;
}

export function useAddToCart() {
  const { user, ready, cartSyncing, cartSyncError, retryCartSync } = useAuth();
  const qc = useQueryClient();
  const actor = user?.id;
  const mutationKey = ['cart-write', actor ?? 'guest'];
  return useMutation({
    mutationKey,
    retry: false,
    networkMode: 'always',
    mutationFn: async ({ product, variant, quantity }: { product: ProductDetail; variant: ProductVariant; quantity: number }) => {
      // Use the normal mutation error path so the product screen always settles its action.
      if (!ready || cartSyncing || qc.isMutating({ mutationKey }) > 1)
        throw new Error('Estamos actualizando el carrito. Inténtalo de nuevo en un momento.');
      if (cartSyncError) throw new Error('Revisa tus productos pendientes en el carrito antes de agregar más.');
      if (!actor) {
        const auth = await supabase.auth.getSession();
        if (auth.error || auth.data.session) throw new ActorChangedError();
        const selection=resolveProductSelection(product,variant.id);
        if (!selection.canBuy || selection.price_usd == null) throw new Error('Esta opción ya no está disponible.');
        await guestCart.add({
          variant_id: variant.id,
          product_id: product.id,
          quantity,
          title: product.title,
          variant_title: product.variants.length > 1 ? variant.title : null,
          image_path: selection.cover?.path ?? (selection.mediaState==='unclassified'?product.general_images?.[0]?.path??null:null),
          product_condition: product.condition,
          price_usd: Number(selection.price_usd),
          availability: product.availability,
        }, selection.maxQuantity);
        // Sign-in can finish while native storage is writing the guest line.
        retryCartSync();
        return;
      }
      await addAccountCart(actor, variant.id, quantity, product.id, () => qc.invalidateQueries({ queryKey: ['cart', actor] }));
    },
  });
}

export function useSetCartQuantity() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const actor = user?.id;
  const mutationKey = ['cart-write',actor ?? 'guest'];
  const changing = useIsMutating({mutationKey})>0;
  const mutation = useMutation({
    mutationKey,
    networkMode: 'always',
    retry: false,
    mutationFn: async ({ variantId, quantity }: { variantId: string; quantity: number }) => {
      if (!actor) {
        const auth = await supabase.auth.getSession();
        if (auth.error || auth.data.session) throw new ActorChangedError();
        await guestCart.setQuantity(variantId,quantity);
        return null;
      }
      const bound = await captureActorApi(actor);
      return changeCartQuantity(bound,variantId,quantity);
    },
    onSettled: async () => {
      if (!actor) return;
      try { await assertCurrentActor(actor); } catch { return; }
      // Quantity, item amounts and subtotal move together on a confirmed read.
      await qc.invalidateQueries({ queryKey: ['cart',actor] });
    },
  });
  const busy = () => qc.isMutating({mutationKey})>0;
  return { ...mutation, isPending: changing || mutation.isPending, busy,
    mutate: (...args: Parameters<typeof mutation.mutate>)=>{ if (!busy()) mutation.mutate(...args); },
  };
}

// ---------- favorites ----------
export function useFavorites() {
  const { user, favoritesSyncing, favoritesSyncError, retryFavoritesSync } = useAuth();
  const qc = useQueryClient();
  const guest = useGuestFavoritesState();
  const key = [...qk.favorites, user?.id];
  const mutationKey = ['favorite-write', user?.id ?? 'guest'];
  const q = useQuery({ queryKey: key, queryFn: async () => {
      const bound = await captureActorApi(user!.id);
      const rows = await bound.api.account.favoritesForBuyer(bound.actorId);
      await bound.assertCurrent();
      return rows;
    }, enabled: !!user && !favoritesSyncing });
  const held = useQuery({ queryKey: pendingFavoritesKey(user?.id), queryFn: () => guestFavorites.pendingMerge(user!.id), enabled: !!user, networkMode: 'always', retry: false });
  const ids = useMemo(() => new Set(user
    ? [...(q.data ?? []).map(entry => entry.product_id), ...(held.data?.productIds ?? [])]
    : guest.data.map(entry => entry.product_id)), [q.data, held.data, guest.data, user]);
  const pending = useMutationState({ filters: { mutationKey, status: 'pending' }, select: mutation => (mutation.state.variables as { productId: string }).productId });
  const toggle = useMutation({
    ...(!user ? { networkMode: 'always' as const } : {}),
    mutationKey,
    mutationFn: async ({ userId, productId, on }: { userId: string | null; productId: string; on: boolean }) => {
      if (!userId) {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (data.session) throw new ActorChangedError();
        return guestFavorites.set(productId, on);
      }
      const bound = await captureActorApi(userId);
      const reserved = await guestFavorites.pendingMerge(userId);
      if (reserved?.productIds.includes(productId)) throw new Error('Primero comprobaremos los favoritos pendientes. Conservamos tu selección.');
      await setSavedProduct(bound,userId,productId,on);
    },
    onMutate: async ({ userId, productId, on }) => {
      if (!userId) return null;
      await assertCurrentActor(userId);
      const queryKey = [...qk.favorites, userId];
      await qc.cancelQueries({ queryKey, exact: true });
      await assertCurrentActor(userId);
      const previous = qc.getQueryData<FavoriteEntry[]>(queryKey)?.find(row => row.product_id === productId) ?? null;
      if (qc.getQueryState(queryKey)) qc.setQueryData<FavoriteEntry[]>(queryKey, (rows = []) => favoriteState(rows, productId, on ? previous ?? { product_id: productId, created_at: new Date().toISOString() } : null));
      return { previous, queryKey, userId };
    },
    onError: async (_error, variables, ctx) => {
      if (!ctx) return;
      try { await assertCurrentActor(ctx.userId); } catch { return; }
      if (qc.getQueryState(ctx.queryKey)) qc.setQueryData<FavoriteEntry[]>(ctx.queryKey, (rows = []) => favoriteState(rows, variables.productId, ctx.previous));
    },
    onSettled: async (_data, _error, variables) => {
      if (!variables.userId) return;
      try { await assertCurrentActor(variables.userId); } catch { return; }
      if (qc.isMutating({ mutationKey: ['favorite-write', variables.userId] }) === 1) {
        await qc.invalidateQueries({ queryKey: [...qk.favorites, variables.userId], exact: true });
        await qc.invalidateQueries({ queryKey: ['favorite-products', variables.userId], refetchType: 'none' });
      }
      await qc.invalidateQueries({ queryKey: qk.product(variables.productId) });
    },
  });
  return {
    ids, isFavorite: (id: string) => ids.has(id), enabled: true,
    pendingIds: user ? held.data?.productIds ?? [] : [],
    working: pending,
    paused: !!user && q.fetchStatus === 'paused',
    loading: user ? q.isPending || favoritesSyncing || held.isPending || !!favoritesSyncError : guest.isPending,
    refreshing: user ? q.isFetching || favoritesSyncing : guest.isFetching,
    error: user ? q.error ?? held.error : guest.error,
    syncing: favoritesSyncing, syncError: user ? favoritesSyncError : null, retrySync: retryFavoritesSync,
    retry: async () => {
      if (!user) return guest.refresh();
      if (held.isError && (await held.refetch()).isError) return { isError: true };
      if (favoritesSyncError) {
        try {
          await retryFavoritesSync();
          if (await guestFavorites.pendingMerge(user.id)) return { isError: true };
        } catch { return { isError: true }; }
      }
      return q.refetch();
    },
    isPending: (id: string) => pending.includes(id) || (!!user && !!held.data?.productIds.includes(id)),
    toggle: ({ productId, on }: { productId: string; on: boolean }, callbacks?: { onSuccess?: () => void; onError?: (error: unknown) => void }) => {
      const sourceKey = user ? [...qk.favorites, user.id] : guestFavoritesKey;
      if (qc.getQueryState(sourceKey)?.status !== 'success' || qc.getMutationCache().findAll({ mutationKey, status: 'pending' }).some(mutation => (mutation.state.variables as { productId: string }).productId === productId)) return false;
      if (user && (favoritesSyncing || favoritesSyncError || held.isError || held.isPending || held.data?.productIds.includes(productId))) return false;
      toggle.mutate({ userId: user?.id ?? null, productId, on }, callbacks);
      return true;
    },
  };
}

// ---------- account ----------
export const useAddresses = () => {
  const { user } = useAuth();
  return useQuery({ queryKey: [...qk.addresses, user?.id], queryFn: () => api.account.addressesForBuyer(user!.id), enabled: !!user });
};
export const useOrders = () => {
  const { user } = useAuth();
  return useQuery({ queryKey: [...qk.orders, user?.id], queryFn: () => api.orders.list(user!.id), enabled: !!user });
};
export const useOrder = (id: string, freshOnMount = false) => {
  const { user } = useAuth();
  return useQuery({ queryKey: [...qk.order(id), user?.id], queryFn: () => api.orders.detail(id, user!.id), enabled: !!user && !!id, refetchInterval: 30_000, refetchOnMount: freshOnMount ? 'always' : true });
};
export const useFulfillmentSteps = () => useQuery({ queryKey: qk.steps, queryFn: api.orders.steps, staleTime: 30 * 60_000 });
export const useNotifications = () => {
  const { user } = useAuth();
  const q = useInfiniteQuery({
    queryKey: [...qk.notifications, user?.id, 'pages'],
    queryFn: async ({ pageParam }) => sanitizeUgcNoticeData(await api.account.notificationPage(user!.id, pageParam, 50)),
    initialPageParam: 0,
    getNextPageParam: (last, _pages, offset) => last.hasMore ? offset + 50 : undefined,
    enabled: !!user,
    refetchInterval: 60_000,
  });
  const data = useMemo(() => q.data ? Array.from(new Map(q.data.pages.flatMap((page) => page.items).map(n => [n.id, n])).values()) : undefined, [q.data]);
  return { ...q, data };
};
export const useUnreadCount = () => {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: [...qk.notifications, user?.id, 'unread'],
    queryFn: () => api.account.notificationUnreadCount(user!.id),
    enabled: !!user,
    refetchInterval: 60_000,
  });
  return user && !q.isError ? q.data ?? 0 : 0;
};
export const usePaymentMethods = () => useQuery({ queryKey: qk.methods, queryFn: api.payments.methods, staleTime: 10 * 60_000 });
export const useProfile = (refreshOnOpen = false) => {
  const { user } = useAuth();
  const actor = user?.id;
  return useQuery({ queryKey: [...qk.profile, actor], enabled: !!actor, refetchOnMount: refreshOnOpen ? 'always' : true, queryFn: async () => {
    const bound = await captureActorApi(actor!);
    const profile = await bound.api.account.profile(actor!);
    await bound.assertCurrent();
    if (profile && profile.id !== actor) throw new ActorChangedError();
    return profile;
  }});
};

/** Link to show the user's photo (private bucket, signed for an hour; refreshed before it expires). */
export const useAvatarUrl = (path: string | null | undefined) => {
  const { user } = useAuth();
  const owner = user?.id;
  return useQuery({
    queryKey: [...qk.avatar(path ?? ''), owner],
    enabled: !!owner && !!path?.startsWith(owner + '/'),
    queryFn: async () => {
      const actor = await captureActorApi(owner!);
      const url = await actor.api.account.avatarUrl(path!);
      await actor.assertCurrent();
      return url;
    },
    staleTime: 50 * 60_000, gcTime: 55 * 60_000,
  });
};

/** Support contact set by the operator; the brand file's email is the fallback while it loads or offline. */
export const useSupport = () => useQuery({ queryKey: qk.support, queryFn: api.catalog.support, staleTime: 60 * 60_000 });
