'use client';
import {
  buyerDeliveryLabel,
  deliveryPayment,
  deliverySteps,
  FLOW_LABEL,
  missingGuide,
  sameDelivery,
  sameDeliveryItems,
  transportStep,
  type DeliveryPayment,
} from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, MapPin, Truck } from 'lucide-react';
import { useState } from 'react';
import { useToast } from './toast';
import { Badge, Button, Dialog, ErrorBox, Field, Input, Notice, Select, Textarea } from './ui';
import { date, dateTime, money } from '@/lib/format';
import { db, run } from '@/lib/kora';
import { usePanelDecision, type BoundPanel } from '@/lib/panel-decision';

export type Step = {
  flow: string;
  code: string;
  seq: number;
  label: string;
  requires_payment: string | null;
  is_terminal: boolean;
  seller_can_set: boolean;
  notify_buyer?: boolean;
  buyer_label?: string | null;
};
export type FulfillmentRow = {
  id: string;
  order_id: string;
  seq: number;
  store_id: string;
  flow: string;
  status: string;
  shipping_method_name: string | null;
  shipping_kind: string | null;
  shipping_usd: string | null;
  eta_min_date: string | null;
  eta_max_date: string | null;
  carrier_name: string | null;
  tracking_number: string | null;
  cargo_batch_id: string | null;
  delivered_at: string | null;
  created_at: string;
  ship_to: Record<string, string | boolean | null>;
  fulfillment_events?: {
    id: number;
    step_code: string;
    note: string | null;
    source: string | null;
    visible_to_buyer: boolean;
    created_at: string;
  }[];
};

export function useSteps() {
  const query = useQuery({
    queryKey: ['fulfillment-steps'],
    queryFn: () => run<Step[]>(db('fulfillment_steps').select('*').order('flow').order('seq')),
    staleTime: 5 * 60000,
  });
  const steps = query.data ?? [];
  return {
    query,
    steps,
    label: (flow: string, code: string) =>
      buyerDeliveryLabel(code, steps.find((s) => s.flow === flow && s.code === code)?.label),
  };
}
type Line = { id: string; title: string; variant_title: string | null; quantity: number; refunded_qty: number };
type Context = {
  f: FulfillmentRow;
  role: 'admin' | 'seller';
  paymentLevel: DeliveryPayment;
  orderNumber: string;
  items: Line[];
  storeName?: string;
  closed?: boolean;
};
type Open = Context & { options: Step[]; current: string };
const transportLabel = (f: FulfillmentRow) =>
  f.shipping_method_name?.trim() || (f.shipping_kind === 'store_pickup' ? 'Retiro en tienda' : 'Método por confirmar');
function eta(f: FulfillmentRow) {
  if (f.status === 'cancelled') return null;
  if (f.delivered_at) return 'Entregado el ' + date(f.delivered_at);
  const from = f.eta_min_date,
    to = f.eta_max_date;
  if (from && to && from !== to) return 'Entre el ' + date(from) + ' y el ' + date(to);
  return from || to ? 'Fecha estimada · ' + date(from || to) : null;
}
export function FulfillmentCard(props: Context) {
  const { f, role, storeName, paymentLevel, closed } = props;
  const { query, steps, label } = useSteps();
  const [open, setOpen] = useState<Open | null>(null);
  const { current, options, waiting, managed } = deliverySteps(steps, f, role, paymentLevel);
  const addr = f.ship_to ?? {};
  const city = [addr.line1, addr.municipality, addr.city, addr.region_name].filter(Boolean).join(', ');
  const events = [...(f.fulfillment_events ?? [])].sort((a, b) => b.id - a.id);
  const state = label(f.flow, f.status);
  const closedNow = closed || f.status === 'cancelled' || f.status === 'delivered' || current?.is_terminal;
  const note = events.find((e) => e.note?.trim());
  return (
    <article className="min-w-0 break-words rounded-2xl border border-line p-3 text-[13px] [overflow-wrap:anywhere] sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold">
            Entrega {f.seq}
            {storeName ? ' · ' + storeName : ''}
          </h3>
          <p className="mt-1 text-ink-2">
            {role === 'admin' ? (FLOW_LABEL[f.flow] || 'Envío') + ' · ' : ''}
            {transportLabel(f)}
            {f.shipping_usd != null && (
              <span className="whitespace-nowrap">
                {Number(f.shipping_usd) === 0 ? ' · Sin costo' : ' · ' + money(f.shipping_usd, 'USD')}
              </span>
            )}
          </p>
          {eta(f) && <p className="mt-1 text-ink-2">{eta(f)}</p>}
        </div>
        <Badge
          className="max-w-full !whitespace-normal"
          tone={f.status === 'delivered' ? 'success' : f.status === 'cancelled' ? 'danger' : 'brand'}
        >
          {state}
        </Badge>
      </div>
      <div className="mt-4 grid gap-3 text-ink-2 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
            <MapPin size={15} aria-hidden />
            {f.shipping_kind === 'store_pickup' ? 'Retira' : 'Destino'}
          </p>
          {addr.anonymized ? (
            <p>Datos anonimizados{addr.city ? ' · ' + addr.city : ''}</p>
          ) : (
            <>
              <p>{[addr.recipient, addr.phone].filter(Boolean).join(' · ')}</p>
              {f.shipping_kind !== 'store_pickup' && <p>{city || 'Sin dirección registrada'}</p>}
              {f.shipping_kind !== 'store_pickup' && addr.reference && <p>Referencia · {addr.reference}</p>}
            </>
          )}
        </div>
        <div className="min-w-0">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-ink">
            <Truck size={15} aria-hidden />
            Transporte
          </p>
          {f.carrier_name && <p>{f.carrier_name}</p>}
          {f.tracking_number ? (
            <p>
              Guía <b className="select-all">{f.tracking_number}</b>
            </p>
          ) : (
            !f.carrier_name && <p>{f.shipping_kind === 'store_pickup' ? 'Retiro en tienda' : 'Sin guía registrada'}</p>
          )}
          {f.cargo_batch_id && <p>En lote de carga</p>}
        </div>
      </div>
      {events.length > 0 && (
        <details className="group mt-3 border-t border-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 py-1 font-semibold text-brand">
            Historial · {events.length} {events.length === 1 ? 'cambio' : 'cambios'}
            <ChevronDown className="group-open:rotate-180" size={16} aria-hidden />
          </summary>
          <ol className="ml-1 border-l border-line pl-4 text-ink-2">
            {events.map((e) => (
              <li key={e.id} className="py-1.5">
                <span>{dateTime(e.created_at)}</span> · <b>{label(f.flow, e.step_code)}</b>
                {!e.visible_to_buyer && ' · Interno'}
                {e.note && e !== events[0] && <p className="mt-1">{e.note}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
      {note?.note && note === events[0] && (
        <p className="mb-2 mt-1 rounded-xl bg-sunken p-3 text-ink-2">
          <b>{note.visible_to_buyer ? 'Última nota' : 'Nota interna'}</b> · {note.note}
        </p>
      )}
      {query.isError ? (
        <ErrorBox error={query.error} onRetry={() => query.refetch()} />
      ) : (
        !closedNow && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            {query.isPending ? (
              <span role="status">Consultando estados…</span>
            ) : options.length ? (
              <>
                <span className="text-ink-2">
                  Siguiente paso disponible · <b>{options[0]!.label}</b>
                </span>
                <Button size="sm" onClick={() => setOpen({ ...props, options, current: state })}>
                  Actualizar estado
                </Button>
              </>
            ) : waiting ? (
              <span className="font-semibold text-ink-2">
                {paymentLevel === 'down_payment'
                  ? 'Falta confirmar el pago completo.'
                  : role === 'seller'
                    ? 'Espera la confirmación antes de preparar el pedido.'
                    : 'Esperando pago'}
              </span>
            ) : managed ? (
              <span>El siguiente paso lo gestiona MAYAMI.</span>
            ) : (
              <span>Sin cambios disponibles para esta entrega.</span>
            )}
          </div>
        )
      )}
      {open && <AdvanceDialog {...open} onClose={() => setOpen(null)} />}
    </article>
  );
}

async function verifyUpdate(bound: BoundPanel, shown: Open, chosen: Step) {
  const { f, role, items, paymentLevel } = shown;
  const actual = await bound.api.orders.steps();
  const available = deliverySteps(actual, f, role, paymentLevel).options.find((s) => s.code === chosen.code);
  if (
    !available ||
    available.label !== chosen.label ||
    available.buyer_label !== chosen.buyer_label ||
    available.requires_payment !== chosen.requires_payment ||
    available.is_terminal !== chosen.is_terminal ||
    available.notify_buyer !== chosen.notify_buyer
  )
    return false;
  if (role === 'seller') {
    const ready = await bound.api.seller.ordersReady();
    const fresh = ready
      ? await bound.api.seller.fulfillment(f.store_id, f.id)
      : (await bound.api.seller.fulfillments(f.store_id)).find((row) => row.id === f.id);
    return (
      !!fresh &&
      fresh.order_status !== 'cancelled' &&
      fresh.order_number === shown.orderNumber &&
      fresh.payment_level === paymentLevel &&
      sameDelivery(f, fresh) &&
      sameDeliveryItems(items, fresh.items)
    );
  }
  const fresh = await run<{
    number: string;
    status: string;
    paid_usd: number;
    total_usd: number;
    payment_obligations: { seq: number; status: string }[];
    fulfillments: FulfillmentRow[];
    order_items: Array<Line & { fulfillment_id: string }>;
  } | null>(
    bound.client
      .from('orders')
      .select(
        'number,status,paid_usd,total_usd,payment_obligations(seq,status),fulfillments(id,order_id,store_id,seq,status,flow,shipping_kind,tracking_number,carrier_name),order_items(id,title,variant_title,quantity,refunded_qty,fulfillment_id)',
      )
      .eq('id', f.order_id)
      .maybeSingle(),
  );
  const delivery = fresh?.fulfillments.find((row) => row.id === f.id);
  return !!(
    delivery &&
    fresh &&
    fresh.status !== 'cancelled' &&
    fresh.number === shown.orderNumber &&
    sameDelivery(f, delivery) &&
    sameDeliveryItems(
      items,
      fresh.order_items.filter((i) => i.fulfillment_id === f.id),
    ) &&
    deliveryPayment(fresh) === paymentLevel
  );
}

function AdvanceDialog(props: Open & { onClose: () => void }) {
  const { f, orderNumber, options, current, onClose } = props;
  const toast = useToast();
  const [step, setStep] = useState('');
  const [note, setNote] = useState('');
  const [tracking, setTracking] = useState(f.tracking_number ?? '');
  const [carrier, setCarrier] = useState(f.carrier_name ?? '');
  const [reviewed, setReviewed] = useState(false);
  const chosen = options.find((s) => s.code === step);
  const shipping = transportStep(chosen?.code);
  const missing = missingGuide(f, step, tracking);
  const enabled = !!chosen && !missing && (!chosen.is_terminal || reviewed);
  const action = usePanelDecision({
    enabled,
    verify: (bound) => verifyUpdate(bound, props, chosen!),
    submit: (bound) =>
      bound.api.seller.advance(f.id, chosen!.code, {
        note: note.trim() || undefined,
        tracking: shipping ? tracking.trim() || undefined : undefined,
        carrier: shipping ? carrier.trim() || undefined : undefined,
      }),
    invalidate: [
      'active-fulfillments',
      'batch-items',
      'admin-order',
      'admin-orders',
      'admin-dashboard',
      'seller-fulfillments',
      'seller-dashboard',
      'seller-sales',
      'balance',
      'admin-order-ledger',
      'fulfillment-steps',
    ],
    complete: () => {
      toast.ok('Entrega actualizada a «' + chosen!.label + '»');
      onClose();
    },
    staleMessage:
      'Cambió la entrega, los productos o el pago. No se actualizó el estado. Revisa los datos antes de continuar.',
  });
  return (
    <Dialog
      open
      onClose={onClose}
      title="Actualizar entrega"
      busy={action.pending}
      footer={
        <>
          <Button variant="ghost" disabled={action.pending} onClick={onClose}>
            {action.issue ? 'Cerrar y revisar' : 'Cancelar'}
          </Button>
          {!action.issue && (
            <Button loading={action.pending} disabled={!enabled} onClick={action.confirm}>
              {chosen?.is_terminal ? 'Confirmar entrega' : 'Guardar'}
            </Button>
          )}
        </>
      }
    >
      <fieldset className="flex min-w-0 flex-col gap-4" disabled={action.pending || !!action.issue}>
        <div className="text-sm">
          <b>
            Pedido {orderNumber} · Entrega {f.seq}
          </b>
          <p className="mt-1 text-ink-2">Estado actual · {current}</p>
        </div>
        <Field label="Nuevo estado" hint="Elige un paso completado. No se puede retroceder.">
          <Select
            value={step}
            onChange={(e) => {
              setStep(e.target.value);
              setReviewed(false);
            }}
          >
            <option value="">Elige un estado</option>
            {options.map((o) => (
              <option key={o.code} value={o.code}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
        {shipping && (
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <Field label="Empresa de envío">
              <Input
                autoComplete="off"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="MRW, Zoom, Tealca…"
              />
            </Field>
            <Field
              label="Número de guía"
              hint={f.tracking_number ? 'Si lo dejas vacío se conserva la guía registrada.' : undefined}
              error={missing ? 'Añade la guía para despachar a domicilio.' : null}
            >
              <Input autoComplete="off" value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </Field>
          </div>
        )}
        <Field label="Nota para el cliente (opcional)">
          <Textarea
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setReviewed(false);
            }}
          />
        </Field>
        {chosen && (
          <Notice
            tone={chosen.is_terminal ? 'warning' : 'info'}
            title={'El cliente verá «' + (chosen.buyer_label || chosen.label) + '»'}
          >
            {chosen.is_terminal
              ? 'Al confirmar se cierra esta entrega y se registra su liquidación.'
              : chosen.notify_buyer
                ? 'El comprador recibirá un aviso del cambio.'
                : 'El cambio aparecerá en el seguimiento.'}
          </Notice>
        )}
        {chosen?.is_terminal && (
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
            <input
              className="h-5 w-5 shrink-0 accent-brand"
              type="checkbox"
              checked={reviewed}
              onChange={(e) => setReviewed(e.target.checked)}
            />
            Verifiqué que el cliente recibió su entrega.
          </label>
        )}
      </fieldset>
      {action.issue && <Notice tone="danger">{action.issue}</Notice>}
    </Dialog>
  );
}
