'use client';
import { checkedCartSummary } from '@kora/api';
import { variantDisplayTitle } from '@kora/core';
import { AlertCircle, ChevronDown, RefreshCw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { guestCart, guestLock } from '@/lib/guest-storage';
import { captureBuyerApi } from '@/lib/actor-api';
import { useAccount } from '@/lib/providers';
import './guest-sync.css';

export function FavoritesSyncNotice() {
  const { favoritesSyncing, favoritesSyncError, retryFavoritesSync } = useAccount();
  if (favoritesSyncing)
    return (
      <p className="notice" role="status">
        Guardando tus favoritos…
      </p>
    );
  if (!favoritesSyncError) return null;
  return (
    <section className="sync-card" data-testid="favorites-sync-pending">
      <div className="sync-content">
        <div className="sync-heading">
          <AlertCircle size={19} aria-hidden />
          Favoritos pendientes
        </div>
        <p role="alert">{favoritesSyncError}</p>
      </div>
      <button type="button" className="button secondary" onClick={retryFavoritesSync}>
        <RefreshCw size={16} aria-hidden />
        Reintentar
      </button>
    </section>
  );
}

export function PendingCartMerge({ atCheckout = false }: { atCheckout?: boolean }) {
  const { session, cartSyncError, cartSyncing, retryCartSync } = useAccount();
  const actor = session?.user.id,
    qc = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [selection, setRemove] = useState<{ key: string; id: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const pending = useQuery({
    queryKey: ['pending-guest-merge', actor, cartSyncError],
    queryFn: () => guestCart.pendingMerge(actor!),
    enabled: !!actor && !!cartSyncError,
    networkMode: 'always',
    retry: false,
  });
  if (!actor) return null;
  if (!cartSyncError)
    return notice && !cartSyncing ? (
      <div className={atCheckout ? 'wrap' : 'cart-recovery'}>
        <p className="sync-confirmed" role="status">
          {notice}
        </p>
      </div>
    ) : null;
  const lines = pending.data?.lines ?? [];
  const remove =
    selection && pending.data?.key === selection.key && lines.some((line) => line.variant_id === selection.id)
      ? selection.id
      : null;
  const cancel = () => {
    if (!running.current) {
      setRemove(null);
      setFailure(null);
      const el = trigger.current;
      requestAnimationFrame(() => el?.focus());
    }
  };
  const reconcile = async (variant: string) => {
    if (!pending.data || remove !== variant || running.current || cartSyncing) return;
    const reserved = pending.data;
    running.current = true;
    setBusy(true);
    setFailure(null);
    setNotice(null);
    try {
      await guestLock('cart.sync:' + actor, async () => {
        const bound = await captureBuyerApi(actor);
        const current = await guestCart.pendingMerge(actor);
        if (
          !current ||
          current.key !== reserved.key ||
          current.payloadJson !== reserved.payloadJson ||
          !current.lines.some((line) => line.variant_id === variant)
        )
          throw new Error('Tus productos cambiaron. Vuelve a revisar la lista.');
        await bound.assertCurrent();
        const result = await bound.api.cart.cancelIntent(
          {
            operation: 'merge',
            payload: JSON.parse(reserved.payloadJson) as { variant_id: string; quantity: number }[],
          },
          reserved.key,
        );
        await bound.assertCurrent();
        if (result.state === 'completed') {
          const summary = checkedCartSummary(await bound.api.cart.summaryReviewed());
          await bound.assertCurrent();
          qc.setQueryData(['cart', actor], summary);
          await guestCart.completeMerge(reserved);
          setNotice('Los productos ya se habían agregado. Revisa las cantidades en el carrito.');
        } else {
          await guestCart.replaceCancelledMerge(
            reserved,
            reserved.lines.filter((line) => line.variant_id !== variant).map((line) => line.variant_id),
            () => crypto.randomUUID(),
            result,
          );
          setNotice('Quitaste el producto de la lista pendiente.');
        }
        await bound.assertCurrent();
      });
      await pending.refetch();
      setRemove(null);
      retryCartSync();
    } catch (error) {
      setFailure((error as Error).message || 'No pudimos comprobar el cambio. Tus productos siguen guardados.');
      await pending.refetch();
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  const disabled = busy || cartSyncing;
  const heading =
    lines.length === 1
      ? '1 producto pendiente'
      : lines.length
        ? lines.length + ' productos pendientes'
        : 'Carrito pendiente';
  return (
    <div className={atCheckout ? 'wrap sync-area' : 'cart-recovery'}>
      <section className="sync-card" data-testid="cart-sync-pending" aria-busy={disabled}>
        <div className="sync-content">
          <h2 className="sync-heading">
            <AlertCircle size={19} aria-hidden />
            {heading}
          </h2>
          <p role="alert">{pending.isError ? pending.error.message : cartSyncError}</p>
        </div>
        <div className="sync-actions">
          <button
            type="button"
            className="button secondary"
            data-testid="cart-sync-retry"
            disabled={disabled || !!remove}
            onClick={retryCartSync}
          >
            <RefreshCw size={16} aria-hidden />
            Reintentar
          </button>
          {lines.length > 0 && (
            <button
              type="button"
              className="sync-disclosure"
              aria-expanded={!!pending.data && expanded}
              aria-controls="sync-lines"
              disabled={disabled}
              onClick={() => {
                setExpanded(!expanded);
                setRemove(null);
                setFailure(null);
              }}
            >
              {expanded ? 'Ocultar' : 'Ver productos'} <ChevronDown size={16} aria-hidden />
            </button>
          )}
        </div>
        {lines.length > 0 && (
          <ul id="sync-lines" className="sync-lines" hidden={!expanded}>
            {lines.map((line) => {
              const variant = variantDisplayTitle(line.variant_title);
              return (
                <li key={line.variant_id}>
                  <div className="sync-line">
                    <span>{line.title || 'Producto guardado'}</span>
                    <small>
                      {[variant, line.quantity === 1 ? '1 unidad' : line.quantity + ' unidades']
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="sync-remove"
                    aria-label={'Quitar de pendientes ' + line.title + (variant ? ' · ' + variant : '')}
                    disabled={disabled || !!remove}
                    onClick={(event) => {
                      trigger.current = event.currentTarget;
                      setFailure(null);
                      if (pending.data) setRemove({ key: pending.data.key, id: line.variant_id });
                    }}
                  >
                    <Trash2 size={18} aria-hidden />
                  </button>
                  {remove === line.variant_id && (
                    <div
                      className="sync-confirm"
                      role="group"
                      aria-label="Quitar de pendientes"
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') cancel();
                      }}
                    >
                      <p>¿Quitar de pendientes? Si ya está en el carrito, podrás ajustar la cantidad allí.</p>
                      {failure && (
                        <p className="error" role="alert">
                          {failure}
                        </p>
                      )}
                      <button type="button" autoFocus disabled={disabled} onClick={cancel}>
                        Conservar
                      </button>
                      <button
                        type="button"
                        data-testid="cart-sync-confirm"
                        disabled={disabled}
                        onClick={() => void reconcile(line.variant_id)}
                      >
                        {busy ? 'Comprobando…' : 'Quitar'}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {atCheckout && (
          <Link prefetch={false} href="/carrito" className="text-link sync-back">
            Volver al carrito
          </Link>
        )}
      </section>
    </div>
  );
}
