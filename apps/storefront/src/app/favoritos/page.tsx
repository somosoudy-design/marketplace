'use client';
import { useContext } from 'react';
import { useMutationState, useMutation, useQuery } from '@tanstack/react-query';
import { useAccount } from '@/lib/providers';
import { browser } from '@/lib/browser';
import { SavedCards, RemovalFeedback } from './list';
import { RemovedFavorite } from '@/components/favorite-feedback';
import { Empty } from '@/components/states';
import { useGuestFavoritesState } from '@/lib/guest-hooks';
import { guestFavorites } from '@/lib/guest-storage';
import { captureBuyerApi } from '@/lib/actor-api';
import { FavoritesSyncNotice } from '@/components/guest-sync';
import { favoriteProductsForIds } from '@/lib/guest-favorite-cards';
import { guestError } from '@/lib/guest-errors';
import Link from 'next/link';
import { authHref } from '@/lib/auth-return';
import './favorites.css';

function Heading({ count, local }: { count: number; local?: boolean }) {
  return (
    <header className="favorites-heading">
      <div>
        <h1>
          Mis favoritos{' '}
          {count > 0 && (
            <span>
              {count} {count === 1 ? 'producto' : 'productos'}
            </span>
          )}
        </h1>
        {local && count > 0 && <p>Guardados en este dispositivo</p>}
      </div>
      {count > 0 && (
        <Link href="/buscar" prefetch={false} className="text-link">
          Explorar
        </Link>
      )}
    </header>
  );
}

function Loading() {
  return (
    <div className="wrap account-page">
      <header className="favorites-heading">
        <h1>Mis favoritos</h1>
      </header>
      <section className="favorites-loading" role="status">
        <span className="sr-only">Cargando favoritos…</span>
        {[1, 2, 3, 4].map((key) => (
          <div key={key} aria-hidden="true" />
        ))}
      </section>
    </div>
  );
}

function GuestFavorites() {
  const guest = useGuestFavoritesState();
  const remember = useContext(RemovedFavorite);
  const remove = useMutation({
    networkMode: 'always',
    mutationFn: async (id: string) => {
      try {
        const auth = await browser().client.auth.getSession();
        if (auth.error || auth.data.session) throw Error('Revisa tu cuenta.');
        await guestFavorites.set(id, false);
        remember?.({ id, title: 'Producto no disponible' });
      } catch (error) {
        throw guestError(error);
      }
    },
  });
  const ids = guest.data.map((entry) => entry.product_id);
  const saved = useQuery({
    queryKey: ['guest-favorite-products', ids],
    enabled: guest.ready && !guest.error && ids.length > 0,
    queryFn: () => favoriteProductsForIds(ids, browser().api.catalog),
    placeholderData: (prev) => prev,
    gcTime: 60000,
  });
  const offline = saved.fetchStatus === 'paused';
  if (!guest.ready || (ids.length > 0 && !guest.error && saved.isPending && !offline)) return <Loading />;
  if (guest.error)
    return (
      <section className="state" role="alert">
        <h1>No pudimos cargar tus favoritos</h1>
        <p>{guest.error.message}</p>
        <button className="button" onClick={() => void guest.refresh()}>
          Volver a intentar
        </button>
      </section>
    );
  const rows = saved.data?.products.filter((p) => ids.includes(p.id)) ?? [];
  const products = rows.filter((p) => saved.data?.metadata[p.id]);
  const missing = ids.filter((id) => !rows.some((p) => p.id === id));
  if (ids.length && saved.isPlaceholderData && !products.length && !offline) return <Loading />;
  return (
    <div className="wrap account-page favorites-page">
      {!!ids.length && <Heading count={ids.length} local />}
      {(offline || saved.isError) && (
        <div className="notice error" role="alert">
          <p>
            {offline
              ? 'Sin conexión. Tus favoritos siguen guardados en este dispositivo; precios y disponibilidad se actualizarán al recuperar la conexión.'
              : 'No pudimos actualizar tus favoritos. Siguen guardados en este dispositivo.'}
          </p>
          <button type="button" className="button secondary" onClick={() => void saved.refetch()}>
            Volver a intentar
          </button>
        </div>
      )}
      {products.length ? (
        <SavedCards products={products} metadata={saved.data!.metadata} />
      ) : !ids.length ? (
        <Empty
          primary
          kind="favorites"
          title="Aún no tienes favoritos"
          text="Toca el corazón de un producto para guardarlo en este dispositivo."
          href={authHref('/cuenta', '/favoritos')}
          action="Inicia sesión para ver los de tu cuenta"
        >
          <Link className="button" prefetch={false} href="/buscar">
            Explorar productos
          </Link>
        </Empty>
      ) : null}
      {saved.isSuccess && !offline && !saved.isPlaceholderData && rows.length > products.length && (
        <p className="notice" role="status">
          Faltan datos de algunos productos.{' '}
          <button className="text-button" disabled={saved.isFetching} onClick={() => void saved.refetch()}>
            Actualizar lista
          </button>
        </p>
      )}
      {saved.isSuccess && !saved.isPlaceholderData && saved.fetchStatus === 'idle' && missing.length > 0 && (
        <div className="notice">
          <p>Algunos productos guardados ya no están disponibles.</p>
          {missing.map((id, index) => (
            <button
              key={id}
              type="button"
              className="text-button"
              disabled={remove.isPending}
              onClick={() => remove.mutate(id)}
            >
              Quitar producto guardado {index + 1}
            </button>
          ))}
        </div>
      )}
      {remove.isError && (
        <p className="notice error" role="alert">
          {remove.error.message}
        </p>
      )}
    </div>
  );
}

function BuyerFavorites({ buyerId }: { buyerId: string }) {
  const { favoritesSyncing, favoritesSyncError } = useAccount();
  const rows = useQuery({
    queryKey: ['favorites', buyerId],
    enabled: !favoritesSyncing,
    queryFn: async () => {
      const bound = await captureBuyerApi(buyerId);
      const list = await bound.api.account.favoritesForBuyer(buyerId);
      await bound.assertCurrent();
      return list;
    },
  });
  const pending = useMutationState({
    filters: { mutationKey: ['favorite-write', buyerId], status: 'pending' },
    select: (m) => m.state.variables as { productId: string; on?: boolean },
  });
  const holds = useQuery({
    queryKey: ['pending-guest-favorites', buyerId, favoritesSyncError],
    enabled: !!favoritesSyncError,
    queryFn: () => guestFavorites.pendingMerge(buyerId),
  });
  const ids = [
    ...new Set([
      ...(rows.data ?? []).map((r) => r.product_id),
      ...(holds.data?.productIds ?? []),
      ...pending.filter((v) => v.on === false).map((v) => v.productId),
    ]),
  ];
  const sorted = [...ids].sort();
  const saved = useQuery({
    queryKey: ['favorite-products', buyerId, sorted],
    enabled: !!ids.length && !favoritesSyncing,
    queryFn: async () => {
      const bound = await captureBuyerApi(buyerId);
      const detail = await favoriteProductsForIds(sorted, bound.api.catalog);
      await bound.assertCurrent();
      return detail;
    },
    placeholderData: (previous, query) => (query?.queryKey[1] === buyerId ? previous : undefined),
    gcTime: 60000,
  });
  const retry = async () => {
    const result = await rows.refetch();
    if (!result.isError && ids.length) await saved.refetch();
  };
  if (favoritesSyncing)
    return (
      <section className="state" role="status">
        Incorporando tus favoritos…
      </section>
    );
  const paused = rows.fetchStatus === 'paused' || (!!ids.length && saved.fetchStatus === 'paused');
  const cards = new Map(saved.data?.products.map((p) => [p.id, p] as const));
  const metadata = saved.data?.metadata ?? {};
  const products = ids.flatMap((id) => {
    const card = cards.get(id);
    return card && metadata[id] ? [card] : [];
  });
  const failed = rows.isError || (!!ids.length && saved.isError);
  const loading =
    rows.isPending ||
    (!!ids.length && (saved.isPending || saved.isPlaceholderData)) ||
    (!!favoritesSyncError && holds.isPending);
  const pendingError = !!favoritesSyncError && holds.isError;
  if (loading && !products.length && !paused && !failed && !favoritesSyncError) return <Loading />;
  const absent = ids.filter((id) => !cards.has(id)).length;
  const partial = ids.length - absent - products.length;
  const confirmed =
    !paused && !loading && !failed && !pending.length && !pendingError && !rows.isFetching && !saved.isFetching;
  const empty = !ids.length && !loading && !failed && !paused && !favoritesSyncError;

  return (
    <div className="wrap account-page favorites-page">
      <FavoritesSyncNotice />
      {empty ? (
        <Empty
          primary
          kind="favorites"
          title="Aún no tienes favoritos"
          text="Toca el corazón de un producto para guardarlo y encontrarlo después."
        />
      ) : (
        <Heading count={ids.length} />
      )}
      {paused && (
        <p className="notice" role="status">
          Sin conexión. Actualizaremos tus favoritos cuando vuelvas a conectarte.
        </p>
      )}
      {failed && (
        <div className="notice error" role="alert">
          No pudimos actualizar tus favoritos.{' '}
          <button className="text-button" type="button" onClick={retry}>
            Reintentar
          </button>
        </div>
      )}
      {pendingError && (
        <p className="notice error" role="alert">
          No pudimos mostrar los favoritos por incorporar. Siguen guardados en este dispositivo.
        </p>
      )}
      {products.length > 0 && <SavedCards products={products} metadata={metadata} />}
      {confirmed && (absent > 0 || partial > 0) && (
        <div className="notice saved-missing" role="status">
          {absent > 0 && (
            <p>
              {absent === 1
                ? 'Un favorito ya no aparece en el catálogo. Sigue en tu lista.'
                : absent + ' favoritos ya no aparecen en el catálogo. Siguen en tu lista.'}
            </p>
          )}
          {partial > 0 && <p>Faltan datos de algunos productos. Tu selección sigue guardada.</p>}
          <button className="text-button" onClick={retry}>
            Actualizar lista
          </button>
        </div>
      )}
    </div>
  );
}
export default function Favorites() {
  const { session, ready } = useAccount();
  if (!ready) return <Loading />;
  const buyerId = session?.user.id;
  return (
    <RemovalFeedback key={buyerId ?? 'guest'} buyerId={buyerId}>
      {buyerId ? <BuyerFavorites buyerId={buyerId} /> : <GuestFavorites />}
    </RemovalFeedback>
  );
}
