'use client';
import { useRef, useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Heart, Search, Undo2, X } from 'lucide-react';
import Link from 'next/link';
import {
  filterSaved,
  favoriteState,
  setSavedProduct,
  type ProductCard,
  type FavoriteEntry,
  type CatalogMetadata,
} from '@kora/api';
import { RemovedFavorite, type RemovedItem } from '@/components/favorite-feedback';
import { ProductGrid } from '@/components/product-card';
import { productSharePath } from '@/lib/product-link';
import { captureBuyerApi } from '@/lib/actor-api';
import { browser } from '@/lib/browser';
import { guestFavorites } from '@/lib/guest-storage';

export function RemovalFeedback({ buyerId, children }: { buyerId?: string; children: ReactNode }) {
  const qc = useQueryClient();
  const [last, setLast] = useState<RemovedItem>();
  const restore = useMutation({
    mutationKey: ['favorite-write', buyerId],
    networkMode: 'always',
    mutationFn: async ({ productId }: { productId: string }) => {
      if (!buyerId) {
        const { data, error } = await browser().client.auth.getSession();
        if (error || data.session) throw Error('Vuelve a abrir tu lista.');
        await guestFavorites.set(productId, true);
        return;
      }
      const bound = await captureBuyerApi(buyerId);
      await setSavedProduct(bound, buyerId, productId, true);
      const key = ['favorites', buyerId];
      if (qc.getQueryState(key))
        qc.setQueryData<FavoriteEntry[]>(key, (old = []) =>
          favoriteState(old, productId, { product_id: productId, created_at: new Date().toISOString() }),
        );
      await qc.invalidateQueries({ queryKey: key, exact: true });
    },
    onSuccess: (_, v) => setLast((prev) => (prev?.id === v.productId ? undefined : prev)),
  });
  return (
    <RemovedFavorite.Provider
      value={(next) => {
        restore.reset();
        setLast(next);
      }}
    >
      {children}
      {last && (
        <aside data-testid="favorite-feedback" className="saved-notice">
          <span role="status">
            <span>{restore.isError ? 'No se pudo recuperar el favorito.' : 'Quitado de favoritos'}</span>
            <small>{last.title}</small>
          </span>
          <button
            className="text-button"
            data-testid="favorite-undo"
            disabled={restore.isPending}
            onClick={() => restore.mutate({ productId: last.id })}
          >
            <Undo2 aria-hidden size={17} />
            {restore.isPending ? 'Guardando…' : restore.isError ? 'Reintentar' : 'Deshacer'}
          </button>
          <button type="button" className="saved-dismiss" aria-label="Cerrar aviso" onClick={() => setLast(undefined)}>
            <X size={18} aria-hidden />
          </button>
        </aside>
      )}
    </RemovedFavorite.Provider>
  );
}

export function SavedCards({
  products,
  metadata,
}: {
  products: ProductCard[];
  metadata: Record<string, CatalogMetadata>;
}) {
  const [term, setTerm] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const visible = filterSaved(products, term);
  const clear = () => {
    setTerm('');
    input.current?.focus();
  };
  const one = visible.length === 1 ? visible[0] : undefined;
  return (
    <div className="saved-collection" data-single={!!one}>
      {(products.length >= 4 || term) && (
        <div className="saved-tools">
          <div className="saved-search">
            <Search size={19} aria-hidden />
            <input
              ref={input}
              aria-label="Buscar en favoritos"
              type="search"
              maxLength={100}
              autoComplete="off"
              value={term}
              placeholder="Nombre, tienda o categoría"
              onKeyDown={(e) => {
                if (e.key === 'Escape' && term) {
                  e.preventDefault();
                  clear();
                }
              }}
              onChange={(e) => setTerm(e.target.value)}
            />
            {term && (
              <button aria-label="Borrar búsqueda de favoritos" type="button" onClick={clear}>
                <X size={18} aria-hidden />
              </button>
            )}
          </div>
          <span role="status">
            {term.trim() ? (visible.length === 1 ? '1 coincidencia' : visible.length + ' coincidencias') : null}
          </span>
        </div>
      )}
      {visible.length ? (
        <>
          <h2 className="sr-only">Productos guardados</h2>
          <ProductGrid products={visible} metadata={metadata} />
        </>
      ) : (
        <section className="saved-empty">
          <Heart size={24} aria-hidden />
          <h2>Sin coincidencias</h2>
          <p>Prueba con otro nombre, tienda o categoría.</p>
          <button type="button" className="text-button" onClick={clear}>
            Ver todos los favoritos
          </button>
        </section>
      )}
      {one && (
        <Link className="saved-open" href={productSharePath(one.slug, undefined, one.id)} prefetch={false}>
          Ver producto
          <ArrowRight aria-hidden size={18} />
        </Link>
      )}
    </div>
  );
}
