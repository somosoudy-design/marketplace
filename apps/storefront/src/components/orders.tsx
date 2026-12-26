'use client';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { ProductPhoto } from './photo';
import { ChevronLeft, ChevronRight, Search, X, Package, Truck } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  buyerDeliveryLabel,
  buyerOrderSummary,
  matchesBuyerOrder,
  orderBalanceUsd,
  obligationBalanceUsd,
  nextBuyerPayment,
  paymentRecordAmount,
  PAYMENT_RECORD_LABEL,
  OBLIGATION_KIND_LABEL,
  OBLIGATION_STATUS_LABEL,
} from '@kora/core';
import { browser } from '@/lib/browser';
import { money } from '@/lib/format';
import { date, currency } from '@/lib/purchase';
import { QueryError } from './buyer';
import { Empty } from './states';
import { ReviewLine } from './review-line';
import { PurchaseHelp } from './offer';
import { BuyerCaseAccess } from './buyer-claim';
import { OrderOpinion } from './order-opinion';
import { OrderCancellation, type CancellationLock } from './order-cancellation';
import { buyerCancellationMessages } from '@kora/api';
import { Fragment } from 'react';
export const ownOrderKey = (buyerId: string, id: string) => ['order', buyerId, id] as const;
export function useOwnOrder(buyerId: string, id: string) {
  return useQuery({
    queryKey: ownOrderKey(buyerId, id),
    queryFn: () => browser().api.orders.detail(id, buyerId),
    staleTime: 0,
    refetchInterval: 20_000,
  });
}
export function Orders({ buyerId }: { buyerId: string }) {
  return <OrderHistory key={buyerId} buyerId={buyerId} />;
}

function OrderHistory({ buyerId }: { buyerId: string }) {
  const [query, setQuery] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const reset = () => {
    setQuery('');
    field.current?.focus();
  };
  const orders = useQuery({
    queryKey: ['orders', buyerId],
    queryFn: () => browser().api.orders.list(buyerId),
    staleTime: 0,
  });
  const entries = orders.data ?? [];
  const results = query.trim() ? entries.filter((o) => matchesBuyerOrder(o, query)) : entries;
  return (
    <div className="wrap commerce-page order-history">
      <Link href="/cuenta" prefetch={false} className="text-link">
        <ChevronLeft size={17} aria-hidden="true" />
        Mi cuenta
      </Link>
      <div className="section-heading">
        <h1>Mis pedidos</h1>
        <Link prefetch={false} href="/buscar" className="text-link">
          Seguir comprando <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
      {orders.fetchStatus === 'paused' && (
        <p className="notice" role="status">
          Sin conexión. Tus pedidos se actualizarán al reconectar.
        </p>
      )}
      {orders.fetchStatus !== 'paused' && orders.isPending && <p role="status">Cargando pedidos…</p>}
      {orders.isError && <QueryError error={orders.error} retry={() => orders.refetch()} />}
      {orders.isSuccess && orders.fetchStatus !== 'paused' && orders.data?.length === 0 && (
        <Empty
          title="Tus compras aparecerán aquí"
          text="Cuando confirmes un pedido podrás consultar sus pagos y entregas."
        />
      )}
      {(entries.length >= 4 || query) && (
        <div className="history-tools" role="search" aria-label="Historial de pedidos">
          <label className="history-search">
            <Search size={18} aria-hidden="true" />
            <input
              ref={field}
              type="search"
              aria-label="Buscar por producto o número de pedido"
              placeholder="Producto o número de pedido"
              autoComplete="off"
              maxLength={120}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {query && (
            <button className="text-button" onClick={reset} aria-label="Borrar búsqueda de pedidos">
              <X size={19} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      <div role="status">
        {entries.length > 0 &&
          !!query.trim() &&
          (results.length ? (
            <p className="history-count">
              {results.length === 1 ? '1 pedido encontrado' : results.length + ' pedidos encontrados'}
            </p>
          ) : (
            <div className="history-empty">
              <h2>Sin coincidencias</h2>
              <p>Prueba con otro nombre o número de pedido.</p>
              <button className="button secondary" onClick={reset}>
                Ver todos mis pedidos
              </button>
            </div>
          ))}
      </div>
      <div className="order-list">
        {results.map((o) => {
          const summary = buyerOrderSummary(o);
          const photo = o.order_items[0]?.image_path;
          return (
            <Link prefetch={false} className="order-list-row" key={o.id} href={`/pedidos/${o.id}`}>
              <div className="order-reference">
                <h2>Pedido {o.number}</h2>
                <span>{date(o.placed_at)}</span>
              </div>
              <div className="order-product">
                <div className="order-image" aria-hidden="true">
                  {photo ? <ProductPhoto id={o.id} title="" path={photo} demo={false} exact /> : <Package size={23} />}
                </div>
                <div>
                  {summary.preview && <span className="order-titles">{summary.preview}</span>}
                  <span className="order-units">{summary.units}</span>
                </div>
              </div>
              <div className="order-progress">
                <span>{summary.status}</span>
                {summary.payment && (
                  <span data-state={summary.review ? 'review' : o.payment_status}>{summary.payment}</span>
                )}
              </div>
              <div className="order-open">
                <strong>{money(o.total_usd)}</strong>
                <span>
                  Ver pedido <ChevronRight size={16} aria-hidden="true" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
export function Order({ buyerId, id }: { buyerId: string; id: string }) {
  const order = useOwnOrder(buyerId, id);
  const [locked, lock] = useState<CancellationLock>(null);
  const steps = useQuery({ queryKey: ['fulfillment-steps'], queryFn: () => browser().api.orders.steps() });
  if (order.fetchStatus === 'paused' && !order.data)
    return (
      <section className="state" role="status">
        <h1>Sin conexión</h1>
        <p>Actualizaremos el estado del pedido cuando vuelvas a conectarte.</p>
        <Link prefetch={false} href="/pedidos" className="text-link">
          Ver mis pedidos
        </Link>
      </section>
    );
  if (order.isPending)
    return (
      <section className="state" role="status">
        Cargando tu pedido…
      </section>
    );
  if (order.isError && !order.data) return <QueryError error={order.error} retry={() => order.refetch()} />;
  const o = order.data;
  if (!o || o.id !== id || o.buyer_id !== buyerId)
    return (
      <Empty
        title="Este pedido no está disponible"
        text="Comprueba el enlace o entra con la cuenta que realizó la compra."
        href="/pedidos"
        action="Ver mis pedidos"
      />
    );
  const { review: pending, status, payment } = buyerOrderSummary(o);
  const outdated = order.fetchStatus === 'paused' || order.isError;
  const outstanding = orderBalanceUsd(o);
  const canPay = !locked && !outdated && !!nextBuyerPayment(o);
  const summaryLocked = !!locked && o.status !== 'cancelled';
  const reload = async () => {
    const update = await order.refetch();
    if (update.isSuccess && update.data?.id === id && update.data.buyer_id === buyerId && locked === 'unknown')
      lock(null);
  };
  return (
    <div className="wrap commerce-page order-detail">
      {outdated && (
        <div className="notice" role="status">
          Mostramos la última información disponible. Comprueba tu conexión y actualiza el estado antes de continuar.
        </div>
      )}
      <Link prefetch={false} className="text-link" href="/pedidos">
        <ChevronLeft size={17} aria-hidden="true" />
        Mis pedidos
      </Link>
      <div className="commerce-heading" id="order-current-state" tabIndex={-1}>
        <span className="eyebrow">{date(o.placed_at)}</span>
        <h1>Pedido {o.number}</h1>
        <p>{locked === 'cancelled' ? 'Cancelado' : [status, payment].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="purchase-layout">
        <section className="purchase-content">
          {summaryLocked && locked && (
            <div className="notice" role="status">
              <p>{buyerCancellationMessages[locked]}</p>
              <button className="text-button" disabled={order.isFetching} onClick={() => void reload()}>
                Actualizar pedido
              </button>
            </div>
          )}
          {o.status === 'cancelled' && Number(o.paid_usd) === 0 && !Number(o.refunded_usd) && (
            <div className="notice" role="status">
              Ya no tienes que pagar este pedido.
            </div>
          )}
          {pending && (
            <div className="notice" role="status">
              <h2>Tu pago está en revisión</h2>
              <p>Te avisaremos cuando se confirme. No necesitas enviarlo de nuevo.</p>
            </div>
          )}
          {o.payment_status === 'refund_due' && (
            <div className="notice" role="status">
              <h2>Devolución pendiente</h2>
              <p>Ya ajustamos el total de tu pedido. Falta completar la devolución del dinero a tu favor.</p>
            </div>
          )}
          {canPay && !pending && (
            <Link prefetch={false} className="button order-payment" href={`/pagar/${id}`}>
              Continuar al pago
            </Link>
          )}
          {o.fulfillments.map((f) => (
            <section className="delivery-block" key={f.id}>
              <h2>
                <Truck size={18} aria-hidden="true" />
                {o.fulfillments.length > 1 && <span>Entrega {f.seq} · </span>}
                <span className="delivery-state">
                  {buyerDeliveryLabel(
                    f.status,
                    steps.data?.find((s) => s.flow === f.flow && s.code === f.status)?.buyer_label,
                  )}
                </span>
              </h2>
              <p className="muted">{[f.shipping_method_name, f.carrier_name].filter(Boolean).join(' · ')}</p>
              {f.tracking_number && (
                <p>
                  Guía: <strong>{f.tracking_number}</strong>
                </p>
              )}
              {o.order_items
                .filter((i) => i.fulfillment_id === f.id)
                .map((i) => (
                  <Fragment key={i.id}>
                    <ReviewLine line={{ ...i, availability: undefined, issue: null }} />
                    {f.status === 'delivered' && o.status !== 'cancelled' ? (
                      <OrderOpinion buyerId={buyerId} item={i} />
                    ) : null}
                  </Fragment>
                ))}
              {f.fulfillment_events.some((e) => e.visible_to_buyer) && (
                <ol className="timeline">
                  {f.fulfillment_events
                    .filter((e) => e.visible_to_buyer)
                    .sort((a, b) => a.created_at.localeCompare(b.created_at))
                    .map((e) => (
                      <li key={e.id}>
                        <strong>
                          {steps.data?.find((s) => s.flow === f.flow && s.code === e.step_code)?.buyer_label ??
                            'Actualización de la entrega'}
                        </strong>
                        <span>{date(e.created_at)}</span>
                        {e.note && <p>{e.note}</p>}
                      </li>
                    ))}
                </ol>
              )}
              <BuyerCaseAccess
                key={buyerId + f.id}
                buyerId={buyerId}
                orderId={id}
                orderStatus={o.status}
                deliveryId={f.id}
                deliveryStatus={f.status}
              />
            </section>
          ))}
          <section className="payment-schedule">
            <h2>Plan de pago</h2>
            {o.payment_obligations.map((p) => {
              const remaining = obligationBalanceUsd(p);
              return (
                <div key={p.id}>
                  <span>
                    {OBLIGATION_KIND_LABEL[p.kind]}
                    {p.kind === 'installment' ? ` ${p.seq}` : ''}
                    <small>
                      {OBLIGATION_STATUS_LABEL[p.status]}
                      {p.due_date && remaining > 0 ? ` · Vence el ${date(p.due_date)}` : ''}
                    </small>
                    {((Number(p.paid_usd) > 0 && remaining > 0) || Number(p.waived_usd) > 0) && (
                      <small>
                        Importe inicial {money(p.amount_usd)}
                        {Number(p.waived_usd) > 0 && <> · Descontado {money(p.waived_usd)}</>}
                        {Number(p.paid_usd) > 0 && remaining > 0 && <> · Pagado {money(p.paid_usd)}</>}
                      </small>
                    )}
                  </span>
                  <strong>
                    {remaining > 0 ? (
                      <>
                        <small>Por pagar</small>
                        {money(remaining)}
                      </>
                    ) : p.status === 'paid' ? (
                      money(p.paid_usd)
                    ) : (
                      '—'
                    )}
                  </strong>
                </div>
              );
            })}
          </section>
          {o.payments.length > 0 && (
            <section className="payment-schedule">
              <h2>Pagos reportados</h2>
              {o.payments.map((p) => {
                const record = paymentRecordAmount(p);
                return (
                  <div key={p.id}>
                    <span>
                      {p.number}
                      <small>
                        {PAYMENT_RECORD_LABEL[p.status]}
                        {p.reference ? ` · Referencia ${p.reference}` : ''}
                      </small>
                      {record.adjusted && <small>Reportaste {currency(p.amount, p.currency)}</small>}
                      {p.rejection_reason && <small className="error">{p.rejection_reason}</small>}
                    </span>
                    <strong>
                      {record.adjusted && <small>Recibido</small>}
                      {currency(record.amount, p.currency)}
                    </strong>
                  </div>
                );
              })}
            </section>
          )}
        </section>
        <aside className="purchase-summary">
          <h2>Resumen del pedido</h2>
          <div>
            <span>Productos</span>
            <strong>{money(o.items_usd)}</strong>
          </div>
          <div>
            <span>Envío</span>
            <strong>{money(o.shipping_usd)}</strong>
          </div>
          {o.discount_usd > 0 && (
            <div>
              <span>Descuento</span>
              <strong>{money(-o.discount_usd)}</strong>
            </div>
          )}
          {o.financing_usd > 0 && (
            <div>
              <span>Financiamiento</span>
              <strong>{money(o.financing_usd)}</strong>
            </div>
          )}
          {Number(o.refunded_usd) > 0 && (
            <div>
              <span>{o.status === 'cancelled' ? 'Anulado al cancelar' : 'Descontado por devoluciones'}</span>
              <strong>−{money(o.refunded_usd)}</strong>
            </div>
          )}
          <div className="summary-total">
            <span>{Number(o.refunded_usd) > 0 ? 'Total actualizado' : 'Total'}</span>
            <strong>{money(o.total_usd)}</strong>
          </div>
          <div>
            <span>Pagado y confirmado</span>
            <strong>{money(o.paid_usd)}</strong>
          </div>
          {!summaryLocked && o.status !== 'cancelled' && (outstanding > 0 || o.payment_status === 'paid') && (
            <div className="order-balance">
              <span>Saldo pendiente</span>
              <strong>{money(outstanding)}</strong>
            </div>
          )}
          <button
            className="text-button"
            disabled={order.isFetching}
            onClick={() => {
              void reload();
              void steps.refetch();
            }}
          >
            {order.isFetching ? 'Actualizando…' : 'Actualizar estado'}
          </button>
          <PurchaseHelp from="/pedidos" />
        </aside>
        <OrderCancellation buyer={buyerId} order={o} busy={order.isFetching || outdated} locked={locked} lock={lock} />
      </div>
    </div>
  );
}
