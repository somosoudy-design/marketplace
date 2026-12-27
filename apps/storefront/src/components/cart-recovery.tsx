'use client';
import Link from 'next/link';
import { browser } from '@/lib/browser';
import { productSharePath } from '@/lib/product-link';
import { useEffect, useRef } from 'react';
import { isAdditionKey } from '@kora/api';
import { readPendingAdditions, resolveAddition } from '@/lib/cart-intents';
import { assertBuyerActor } from '@/lib/actor-api';
import { CircleHelp, RefreshCw } from 'lucide-react';
import './guest-sync.css';
import {
  type PendingAddition,
  type CheckoutSummary,
  additionProductId,
  matchingAdditionProduct,
  pendingAdditionDescription,
} from '@kora/api';
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export function useAdditionCheck(buyerId: string) {
  const qc = useQueryClient();
  const mutationKey = ['cart-write', buyerId];
  const writing = useIsMutating({ mutationKey }) > 0;
  const queryKey = ['pending-cart-additions', buyerId];
  const pending = useQuery({
    queryKey,
    queryFn: () => readPendingAdditions(buyerId),
    enabled: !writing,
    staleTime: 0,
    retry: false,
    networkMode: 'always',
  });
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if (e.storageArea !== localStorage || (e.key !== null && !isAdditionKey(buyerId, e.key))) return;
      void qc.invalidateQueries({ queryKey: ['pending-cart-additions', buyerId] });
      void qc.invalidateQueries({ queryKey: ['cart', buyerId] });
      void qc.invalidateQueries({ queryKey: ['checkout', buyerId] });
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, [qc, buyerId]);
  const verify = useMutation({
    mutationKey,
    retry: false,
    networkMode: 'always',
    mutationFn: async (row: PendingAddition) => {
      if (qc.isMutating({ mutationKey }) > 1) throw Error('Espera un momento.');
      const { summary, notice, cancelled, currentUnits } = await resolveAddition(buyerId, row);
      await qc.cancelQueries({ queryKey: ['cart', buyerId] });
      await assertBuyerActor(buyerId);
      qc.setQueryData(['cart', buyerId], summary);
      return { notice, cancelled, currentUnits, row };
    },
    onSettled: async (_data, err) => {
      await qc.invalidateQueries({ queryKey, refetchType: 'none' });
      await qc.invalidateQueries({ queryKey: ['checkout', buyerId] });
      // Keep the last usable summary on screen if its replacement was inconclusive.
      if (err) await qc.invalidateQueries({ queryKey: ['cart', buyerId], refetchType: 'none' });
    },
  });
  const next = pending.data?.[0];
  const checking = verify.isPending;
  const busy = writing || pending.isFetching;
  const unreadable = pending.isError;
  return {
    busy,
    checking,
    unreadable,
    next,
    count: pending.data?.length ?? 0,
    blocked: busy || !pending.isSuccess || !!next,
    notice: verify.data?.notice,
    resolved: verify.data,
    failed: verify.isError && verify.variables.intent.key === next?.intent.key,
    check: () => {
      if (busy || qc.isMutating({ mutationKey })) return;
      if (unreadable) void pending.refetch();
      else if (next) verify.mutate(next);
    },
  };
}

type Props = { state: ReturnType<typeof useAdditionCheck>; cart?: CheckoutSummary };

export function AdditionCheck({ state, cart }: Props) {
  const { next, resolved, busy, unreadable, failed, count, checking, check } = state;
  const current =
    resolved &&
    cart?.groups.flatMap((group) => group.lines).find((line) => line.variant_id === resolved.row.intent.slot);
  const notice = resolved && current?.quantity === resolved.currentUnits ? resolved.notice : undefined;
  const row = next ?? (notice && resolved?.cancelled ? resolved.row : undefined);
  const productId = additionProductId(row);
  const product = useQuery({
    queryKey: ['product', productId],
    enabled: !!productId,
    queryFn: () => browser().api.catalog.product(productId!),
    retry: false,
  });
  const match = matchingAdditionProduct(row, product.data);
  const info = next ? pendingAdditionDescription(next, cart, match) : null;
  const heading = unreadable
    ? 'Revisa el carrito'
    : count > 1
      ? count + ' cambios por comprobar'
      : '¿Se agregó el producto?';
  const description = unreadable
    ? 'No pudimos leer los cambios guardados en este dispositivo. Inténtalo de nuevo.'
    : 'Si el cambio sigue pendiente, se cancelará sin agregar más unidades.';
  const action = unreadable ? 'Reintentar' : count > 1 ? 'Comprobar primer cambio' : 'Comprobar cambio';
  const failure = 'No pudimos confirmar el cambio. Revisa tu conexión y vuelve a intentarlo.';

  const focusAfterCheck = useRef(false);
  const status = useRef<HTMLParagraphElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusAfterCheck.current && !busy && (notice || failed)) {
      focusAfterCheck.current = false;
      (trigger.current ?? status.current)?.focus({ preventScroll: true });
    }
  }, [notice, failed, busy]);
  if (!unreadable && !next && !notice) return null;
  return (
    <div className="cart-recovery" data-testid="cart-add-recovery">
      {notice && (
        <p className="sync-confirmed" role="status" ref={status} tabIndex={-1}>
          {notice}
          {!next && row && match && (
            <Link
              data-testid="cart-revisit-product"
              className="text-link"
              prefetch={false}
              href={productSharePath(match.slug, row.intent.slot, match.id)}
            >
              Volver al producto
            </Link>
          )}
        </p>
      )}
      {(next || unreadable) && (
        <section className="sync-card" aria-busy={checking}>
          <div className="sync-content">
            <h2 className="sync-heading">
              <CircleHelp size={19} aria-hidden />
              {heading}
            </h2>
            {!unreadable && info && (
              <p className="sync-selection">
                {info.title && <strong>{info.title}</strong>}
                <span>{info.detail}</span>
              </p>
            )}
            <p>{description}</p>
            {failed && !unreadable && (
              <p className="error" role="alert">
                {failure}
              </p>
            )}
          </div>
          <button
            type="button"
            ref={trigger}
            className="button"
            data-testid="cart-check-add"
            disabled={busy}
            onClick={() => {
              focusAfterCheck.current = true;
              check();
            }}
          >
            <RefreshCw size={16} aria-hidden />
            {checking ? 'Comprobando…' : action}
          </button>
        </section>
      )}
    </div>
  );
}
