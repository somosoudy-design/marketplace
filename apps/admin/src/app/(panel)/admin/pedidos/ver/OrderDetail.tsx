'use client';
import {
  orderBalanceUsd,
  deliveryPayment,
  obligationBalanceUsd,
  paymentRecordAmount,
  OBLIGATION_KIND_LABEL,
  OBLIGATION_STATUS_LABEL,
  ORDER_STATUS_LABEL,
  PAYMENT_RECORD_LABEL,
  PAYMENT_STATUS_LABEL,
  variantDisplayTitle,
} from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FulfillmentCard, type FulfillmentRow } from '@/components/Fulfillment';
import { type ReviewItem, type ReviewOrder, overdue } from '@/lib/order-review';
import { useOrderDay } from '@/lib/use-order-day';
import { validPanelId } from '@/lib/panel-navigation';
import { RefundDialog, RefundDue } from './Refunds';
import { Ledger } from './Ledger';
import './order.css';
import { Badge, Button, Card, ErrorBox, Loading, Empty, PageHeader, Table, Td, Thumb } from '@/components/ui';
import { date, dateTime, money, orderPayTone, paymentTone } from '@/lib/format';
import { useProfiles, useQueryId, useStoresIndex } from '@/lib/hooks';
import { catalogImage, db, run } from '@/lib/kora';

type Item = ReviewItem & {
  fulfillment_id: string;
  image_path: string | null;
  line_total_usd: string;
  commission_usd: string;
  refunded_qty: number;
  refunded_usd: string;
};
type Order = ReviewOrder & {
  id: string;
  number: string;
  buyer_id: string;
  status: string;
  payment_status: string;
  items_usd: string;
  shipping_usd: string;
  discount_usd: string;
  financing_usd: string;
  refunded_usd: string;
  total_usd: string;
  paid_usd: string;
  plan_code: string;
  placed_at: string;
  notes: string | null;
  cancel_reason: string | null;
  is_demo: boolean;
  order_items: Item[];
  fulfillments: FulfillmentRow[];
  payment_obligations: {
    id: string;
    seq: number;
    kind: string;
    amount_usd: string;
    paid_usd: string;
    waived_usd: string;
    due_date: string;
    status: string;
  }[];
  payments: {
    id: string;
    number: string;
    currency: string;
    amount: string;
    amount_received: string | null;
    usd_recognized: string | null;
    status: string;
    created_at: string;
  }[];
  refunds: {
    id: string;
    amount_usd: string;
    reason: string;
    quantity: number | null;
    restock: boolean;
    created_at: string;
  }[];
};

export default function OrderDetail() {
  const id = useQueryId();
  if (!validPanelId(id))
    return (
      <Empty
        title="Revisa el enlace del pedido"
        action={
          <Link href="/admin/pedidos" className="font-bold text-brand">
            Buscar un pedido
          </Link>
        }
      />
    );
  return <Detail key={id} id={id} />;
}
function Detail({ id }: { id: string }) {
  const stores = useStoresIndex();
  const day = useOrderDay();
  const [refund, setRefund] = useState<{ item: Item; order: Order; buyer: string } | null>(null);
  const q = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () =>
      run<Order | null>(
        db('orders')
          .select(
            '*,order_items(*),fulfillments(*,fulfillment_events(*)),payment_obligations(*),payments(id,number,currency,amount,amount_received,usd_recognized,status,created_at),refunds(*)',
          )
          .eq('id', id)
          .maybeSingle(),
      ),
  });
  const name = useProfiles([q.data?.buyer_id]);
  const current = q.data?.id;
  useEffect(() => {
    if (!current) return;
    const target = window.location.hash.slice(1);
    if (!['saldo', 'pagos', 'productos', 'entregas', 'movimientos'].includes(target)) return;
    // During a direct visit the record has not yet loaded when the browser resolves the hash.
    const frame = window.requestAnimationFrame(() => {
      const section = document.getElementById(target);
      if (!section) return;
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [current]);
  if (q.isPending) return <Loading rows={8} />;
  if (q.isError) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const o = q.data;
  if (!o)
    return (
      <Empty
        title="Pedido no disponible"
        body="Revisa el enlace y la cuenta con la que entraste."
        action={
          <Link className="font-bold text-brand" href="/admin/pedidos">
            Ver pedidos
          </Link>
        }
      />
    );
  const buyer = name(o.buyer_id);
  const due = orderBalanceUsd(o);
  const plan =
    ({ full: 'Plan de un pago', deposit_50: 'Anticipo del 50 %', three_parts: '3 cuotas' } as Record<string, string>)[
      o.plan_code
    ] ?? 'Plan ' + o.plan_code;
  const refundDue = o.payment_status === 'refund_due';

  return (
    <>
      <Link
        href="/admin/pedidos"
        className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink"
      >
        <ArrowLeft size={16} /> Pedidos
      </Link>
      <PageHeader
        title={`Pedido ${o.number}`}
        description={`${buyer} · ${dateTime(o.placed_at)} · ${plan}`}
        actions={
          <>
            <Badge>{ORDER_STATUS_LABEL[o.status]}</Badge>
            <Badge tone={orderPayTone[o.payment_status]}>{PAYMENT_STATUS_LABEL[o.payment_status]}</Badge>
            {o.is_demo ? <Badge tone="editorial">Demo</Badge> : null}
          </>
        }
      />
      {refundDue && <RefundDue order={o} buyer={buyer} />}
      <nav className="order-jumps" aria-label="Secciones del pedido">
        <a href="#saldo">Saldo · {money(due, 'USD')}</a>
        <a href="#entregas">Entregas</a>
        <a href="#productos">Productos</a>
        <a href="#pagos">Pagos</a>
        <a href="#movimientos">Movimientos</a>
      </nav>
      <div className="panel-order-grid">
        <Card title="Entregas" id="entregas">
          {o.fulfillments.length === 0 && <p className="text-sm text-ink-2">Todavía no hay entregas asociadas.</p>}
          <div className="flex flex-col gap-3">
            {[...o.fulfillments]
              .sort((a, b) => a.seq - b.seq)
              .map((f) => (
                <FulfillmentCard
                  key={f.id}
                  f={f}
                  role="admin"
                  storeName={stores.name(f.store_id)}
                  paymentLevel={deliveryPayment(o)}
                  orderNumber={o.number}
                  closed={o.status === 'cancelled'}
                  items={o.order_items.filter((i) => i.fulfillment_id === f.id)}
                />
              ))}
          </div>
        </Card>
        <Card id="productos" title="Productos" padded={false}>
          <Table head={['Producto', 'Tienda', 'Unidades', 'Total inicial', 'Comisión inicial', 'Reembolsado', '']}>
            {o.order_items.map((i) => (
              <tr key={i.id}>
                <Td>
                  <div className="flex items-center gap-3">
                    <Thumb src={catalogImage(i.image_path)} alt={i.title} size={32} />
                    <div>
                      <p className="font-semibold">{i.title}</p>
                      {variantDisplayTitle(i.variant_title) ? (
                        <p className="text-[12px] text-ink-3">{variantDisplayTitle(i.variant_title)}</p>
                      ) : null}
                    </div>
                  </div>
                </Td>
                <Td className="whitespace-nowrap">{stores.name(i.store_id)}</Td>
                <Td className="tabular">{i.quantity}</Td>
                <Td className="tabular whitespace-nowrap">{money(i.line_total_usd, 'USD')}</Td>
                <Td className="tabular whitespace-nowrap text-ink-2">{money(i.commission_usd, 'USD')}</Td>
                <Td className="tabular whitespace-nowrap">
                  {i.refunded_qty ? `${i.refunded_qty} · ${money(i.refunded_usd, 'USD')}` : '—'}
                </Td>
                <Td className="text-right">
                  {o.status !== 'cancelled' && i.refunded_qty < i.quantity ? (
                    <Button size="sm" variant="secondary" onClick={() => setRefund({ order: o, item: i, buyer })}>
                      Reembolsar
                    </Button>
                  ) : null}
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
        <aside className="panel-order-side">
          <Card title="Saldo" id="saldo">
            <dl className="tabular flex flex-col gap-1.5 text-sm">
              <Row k="Productos" v={money(o.items_usd, 'USD')} />
              <Row k="Envío" v={money(o.shipping_usd, 'USD')} />
              {Number(o.financing_usd) ? <Row k="Recargo por cuotas" v={money(o.financing_usd, 'USD')} /> : null}
              {Number(o.discount_usd) ? <Row k="Descuento" v={`−${money(o.discount_usd, 'USD')}`} /> : null}
              {Number(o.refunded_usd) > 0 && (
                <Row
                  k={o.status === 'cancelled' ? 'Anulado' : 'Devoluciones y anulaciones'}
                  v={'−' + money(o.refunded_usd, 'USD')}
                />
              )}
              <Row
                k={Number(o.refunded_usd) > 0 ? 'Total actualizado' : 'Total'}
                v={money(o.total_usd, 'USD')}
                strong
              />
              <Row k="Pagado y confirmado" v={money(o.paid_usd, 'USD')} />
              <Row k="Saldo pendiente" v={money(due, 'USD')} strong />
            </dl>
          </Card>
          <Card title="Plan de pago">
            {o.payment_obligations.length === 0 ? (
              <p className="text-sm text-ink-2">No hay cuotas registradas.</p>
            ) : (
              <ul className="panel-order-records">
                {[...o.payment_obligations]
                  .sort((a, b) => a.seq - b.seq)
                  .map((ob) => {
                    const remaining = obligationBalanceUsd(ob);
                    const late = overdue(ob.status, ob.due_date, day);
                    return (
                      <li key={ob.id}>
                        <div>
                          <b>
                            {ob.kind === 'full' ? 'Pago único' : (OBLIGATION_KIND_LABEL[ob.kind] ?? ob.kind)}
                            {ob.kind === 'installment' ? ' ' + ob.seq : ''}
                          </b>
                          <Badge
                            tone={
                              ob.status === 'paid'
                                ? 'success'
                                : ob.status === 'cancelled'
                                  ? 'neutral'
                                  : late
                                    ? 'danger'
                                    : 'warning'
                            }
                          >
                            {OBLIGATION_STATUS_LABEL[ob.status]}
                          </Badge>
                        </div>
                        <div>
                          <span>
                            {remaining > 0 ? (late ? 'Venció el ' : 'Vence el ') : ''}
                            {date(ob.due_date)}
                          </span>
                          <span>Inicial {money(ob.amount_usd, 'USD')}</span>
                        </div>
                        {(Number(ob.paid_usd) > 0 || Number(ob.waived_usd) > 0) && (
                          <div>
                            <span>Pagado {money(ob.paid_usd, 'USD')}</span>
                            {Number(ob.waived_usd) > 0 && <span>Descontado {money(ob.waived_usd, 'USD')}</span>}
                          </div>
                        )}
                        {remaining > 0 && (
                          <div>
                            <b>Por pagar</b>
                            <b>{money(remaining, 'USD')}</b>
                          </div>
                        )}
                      </li>
                    );
                  })}
              </ul>
            )}
          </Card>
          <Card title="Pagos" id="pagos">
            {!o.payments.length ? (
              <p className="text-sm text-ink-2">Sin pagos registrados.</p>
            ) : (
              <ul className="panel-order-records">
                {[...o.payments]
                  .sort((a, b) => b.created_at.localeCompare(a.created_at))
                  .map((p) => {
                    const record = paymentRecordAmount(p);
                    return (
                      <li key={p.id}>
                        <div>
                          <Link
                            prefetch={false}
                            className="inline-flex min-h-11 items-center font-bold text-brand"
                            href={'/admin/pagos?id=' + encodeURIComponent(p.id)}
                          >
                            {p.number}
                          </Link>
                          <Badge tone={paymentTone[p.status]}>{PAYMENT_RECORD_LABEL[p.status]}</Badge>
                        </div>
                        <div>
                          <span>{dateTime(p.created_at)}</span>
                          <b>
                            {record.adjusted ? 'Recibido ' : ''}
                            {money(record.amount, p.currency)}
                          </b>
                        </div>
                        {record.adjusted && (
                          <div>
                            <span>Reportado</span>
                            <span>{money(p.amount, p.currency)}</span>
                          </div>
                        )}
                        {p.usd_recognized != null && (
                          <div>
                            <span>Acreditado</span>
                            <span>{money(p.usd_recognized, 'USD')}</span>
                          </div>
                        )}
                      </li>
                    );
                  })}
              </ul>
            )}
          </Card>
          {o.refunds.length ? (
            <Card title="Reembolsos">
              <ul className="flex flex-col gap-2 text-sm">
                {o.refunds.map((r) => (
                  <li key={r.id}>
                    <b className="tabular">{money(r.amount_usd, 'USD')}</b> · {r.reason}
                    <span className="block text-[12px] text-ink-3">
                      {dateTime(r.created_at)}
                      {r.restock ? ' · volvió al inventario' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </aside>
        <Ledger id={id} />
      </div>
      {refund && <RefundDialog {...refund} onClose={() => setRefund(null)} />}
    </>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div
      className={`flex flex-wrap justify-between gap-1.5 ${strong ? 'border-t border-line pt-1.5 font-bold' : 'text-ink-2'}`}
    >
      <dt>{k}</dt>
      <dd className="ml-auto">{v}</dd>
    </div>
  );
}
