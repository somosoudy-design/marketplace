'use client';
import { useRef, useState, useEffect } from 'react';
import { PackageX } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  buyerCancellationMessages,
  canCancelBuyerOrder,
  cancelBuyerOrder,
  type OrderDetail,
  type CancellationResult,
} from '@kora/api';
import { buyerOrderSummary } from '@kora/core';
import { captureBuyerApi } from '@/lib/actor-api';
import { money } from '@/lib/format';
import './order-cancellation.css';

export type CancellationLock = 'cancelled' | 'unknown' | null;

export function OrderCancellation({
  buyer,
  order,
  busy,
  locked,
  lock,
}: {
  buyer: string;
  order: OrderDetail;
  busy: boolean;
  locked: CancellationLock;
  lock: (state: CancellationLock) => void;
}) {
  const qc = useQueryClient();
  const [review, setReview] = useState<OrderDetail | null>(null);
  const [outcome, setOutcome] = useState<CancellationResult['status'] | null>(null);
  const gate = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const modal = dialog.current;
    if (!review || !modal) return;
    modal.showModal();
    return () => {
      modal.close();
    };
  }, [review]);
  const cancel = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async (snapshot: OrderDetail) => cancelBuyerOrder(await captureBuyerApi(buyer), buyer, snapshot, 'web'),
    onSuccess: async (result) => {
      const key = ['order', buyer, order.id];
      if (result.status === 'unknown' || result.status === 'cancelled') lock(result.status);
      await qc.cancelQueries({ queryKey: key, exact: true });
      if (result.latest) qc.setQueryData(key, result.latest);
      setOutcome(result.status);
      if (!result.latest) void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: ['orders', buyer] });
      if (result.status === 'cancelled') void qc.invalidateQueries({ queryKey: ['cart', buyer] });
    },
    onError: () => setOutcome('failed'),
  });
  const close = () => {
    if (cancel.isPending) return;
    dialog.current?.close();
    setReview(null);
    setOutcome(null);
    gate.current = false;
    requestAnimationFrame(() => {
      const target = trigger.current;
      if (target && !target.disabled) target.focus();
      else document.getElementById('order-current-state')?.focus();
    });
  };
  if (!review && (!canCancelBuyerOrder(order, buyer) || locked)) return null;
  const summary = review && buyerOrderSummary(review);
  return (
    <div className="order-cancellation">
      <button
        type="button"
        ref={trigger}
        className="text-button"
        aria-haspopup="dialog"
        disabled={busy || cancel.isPending || !!locked}
        onClick={() => {
          if (!busy && !locked) setReview(order);
        }}
      >
        Cancelar pedido
      </button>
      {review && summary && (
        <dialog
          ref={dialog}
          className="cancel-purchase"
          aria-labelledby="cancel-title"
          aria-describedby="cancel-detail"
          onCancel={(e) => {
            e.preventDefault();
            if (!cancel.isPending) close();
          }}
        >
          <div className="cancel-content">
            <span className="cancel-mark" data-done={outcome === 'cancelled'}>
              <PackageX size={22} aria-hidden />
            </span>
            <h2 id="cancel-title">
              {outcome === 'cancelled' ? 'Pedido cancelado' : outcome ? 'Revisa tu pedido' : '¿Cancelar este pedido?'}
            </h2>
            <div className="cancel-reference">
              <strong>Pedido {review.number}</strong>
              {!outcome && (
                <>
                  <span>
                    {summary.units} · {money(review.total_usd)}
                  </span>
                  {summary.preview && <span>{summary.preview}</span>}
                </>
              )}
            </div>
            <p id="cancel-detail" role={outcome && outcome !== 'cancelled' ? 'alert' : 'status'}>
              {outcome
                ? outcome === 'cancelled'
                  ? 'Ya no tienes que pagar este pedido.'
                  : buyerCancellationMessages[outcome]
                : 'Se liberarán los productos reservados. Si cambias de opinión, tendrás que hacer un nuevo pedido.'}
            </p>
            <div className="cancel-buttons">
              <button type="button" className="button secondary" onClick={close} disabled={cancel.isPending}>
                {outcome ? 'Ver pedido' : 'Conservar el pedido'}
              </button>
              {!outcome && (
                <button
                  type="button"
                  className="button confirm-cancel"
                  disabled={cancel.isPending}
                  aria-busy={cancel.isPending}
                  onClick={() => {
                    if (!gate.current && !cancel.isPending) {
                      gate.current = true;
                      cancel.mutate(review);
                    }
                  }}
                >
                  {cancel.isPending ? 'Comprobando…' : 'Sí, cancelar pedido'}
                </button>
              )}
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
