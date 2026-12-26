'use client';
import { D, orderBalanceUsd, variantDisplayTitle } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { payoutMethods } from '@/components/Payouts';
import { useToast } from '@/components/toast';
import { Button, Dialog, ErrorBox, Field, Input, Loading, Notice, Select, Textarea, Toggle } from '@/components/ui';
import { decimalInput } from '@/lib/decimal-input';
import { money } from '@/lib/format';
import { kora, run } from '@/lib/kora';
import {
  refundBalance,
  reviewedUnits,
  sameItem,
  sameOrder,
  type ReviewItem,
  type ReviewOrder,
} from '@/lib/order-review';
import { usePanelDecision, type BoundPanel } from '@/lib/panel-decision';

const invalidate = [
  'admin-order',
  'admin-orders',
  'admin-refund-balance',
  'admin-order-ledger',
  'admin-dashboard',
  'admin-payments',
  'payment-obligations',
  'balance',
  'payouts',
  'seller-sales',
  'stock',
  'products',
  'admin-products',
];
type Intent = { order: ReviewOrder; buyer: string };
type Props = Intent & { onClose: () => void };
const usd = (amount: number | string) => money(amount, 'USD');

async function checkOrder(bound: BoundPanel, order: ReviewOrder) {
  const fresh = await run<ReviewOrder | null>(
    bound.client
      .from('orders')
      .select('id,number,buyer_id,updated_at,status,payment_status,total_usd,paid_usd,refunded_usd')
      .eq('id', order.id)
      .maybeSingle(),
  );
  return sameOrder(order, fresh);
}

function Confirmation({ label, checked, toggle }: { label: string; checked: boolean; toggle: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
      <input
        type="checkbox"
        className="h-5 w-5 shrink-0 accent-brand"
        checked={checked}
        onChange={(e) => toggle(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export function RefundDialog({ order, buyer, item, onClose }: Props & { item: ReviewItem }) {
  const toast = useToast();
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(false);
  const [review, setReview] = useState(false);
  const max = item.quantity - item.refunded_qty;
  const units = reviewedUnits(qty, max);
  const amount = units ? D(item.unit_price_usd).times(units).toNumber() : 0;
  const valid = !!units && amount > 0 && amount <= Number(order.total_usd);
  const enabled = valid && !!reason.trim() && review;
  const action = usePanelDecision({
    enabled,
    verify: async (bound) => {
      if (!units || !(await checkOrder(bound, order))) return false;
      const fresh = await run<ReviewItem | null>(
        bound.client
          .from('order_items')
          .select('id,quantity,refunded_qty,unit_price_usd,variant_id,store_id,title,variant_title')
          .eq('order_id', order.id)
          .eq('id', item.id)
          .maybeSingle(),
      );
      return sameItem(item, fresh);
    },
    submit: (bound) => bound.api.admin.refundItem(item.id, units!, reason.trim(), restock),
    complete: (r) => {
      toast.ok(
        'Reembolso registrado por ' +
          usd(r.refunded_usd) +
          (Number(r.refund_due_usd) > 0 ? '. Por devolver al cliente ' + usd(r.refund_due_usd) : ''),
      );
      onClose();
    },
    invalidate,
    staleMessage:
      'Cambió el pedido o las unidades disponibles. No se envió el reembolso. Revisa el pedido actualizado.',
  });
  const credit = valid ? D(amount).minus(orderBalanceUsd(order)) : D(0);
  return (
    <Dialog
      open
      busy={action.pending}
      onClose={onClose}
      title="Reembolsar producto"
      footer={
        <>
          <Button variant="ghost" disabled={action.pending} onClick={onClose}>
            {action.issue ? 'Cerrar y revisar' : 'Cancelar'}
          </Button>
          {!action.issue && (
            <Button variant="danger" loading={action.pending} disabled={!enabled} onClick={action.confirm}>
              Registrar reembolso
            </Button>
          )}
        </>
      }
    >
      <fieldset className="flex min-w-0 flex-col gap-4" disabled={action.pending || !!action.issue}>
        <div className="text-sm [overflow-wrap:anywhere]">
          <p className="text-ink-2">
            Pedido {order.number} · {buyer}
          </p>
          <p className="mt-1 font-semibold">
            {item.title}
            {variantDisplayTitle(item.variant_title) ? ' · ' + variantDisplayTitle(item.variant_title) : ''}
          </p>
          <p>{usd(item.unit_price_usd)} por unidad</p>
        </div>
        <Field
          label="Unidades"
          hint={'Puedes reembolsar hasta ' + max + '.'}
          error={
            units
              ? !valid
                ? 'El importe supera el total actualizado del pedido.'
                : null
              : 'Escribe un número entero entre 1 y ' + max + '.'
          }
        >
          <Input
            value={qty}
            inputMode="numeric"
            autoComplete="off"
            onChange={(e) => {
              setQty(e.target.value);
              setReview(false);
            }}
          />
        </Field>
        <Field label="Motivo del reembolso">
          <Textarea
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setReview(false);
            }}
            placeholder="Indica qué ocurrió con el producto."
          />
        </Field>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span>Devolver las unidades al inventario</span>
          <Toggle
            label="Devolver al inventario"
            checked={restock}
            onChange={(v) => {
              setRestock(v);
              setReview(false);
            }}
          />
        </div>
        {valid && (
          <div className="rounded-xl bg-sunken p-4 text-sm" role="status">
            <p className="flex flex-wrap items-center justify-between gap-2">
              <b>Reembolso</b>
              <b>{usd(amount)}</b>
            </p>
            <p className="mt-2">
              El total quedará en <b>{usd(D(order.total_usd).minus(amount).toNumber())}</b>.{' '}
              {credit.gt(0)
                ? 'Se estima una nueva devolución de ' + usd(credit.toNumber()) + ' a favor del cliente.'
                : 'El importe se descontará de lo que falta por pagar.'}
            </p>
            <p className="mt-2 text-ink-2">El cliente recibirá un aviso. La transferencia se realiza por separado.</p>
          </div>
        )}
        {valid && (
          <Confirmation
            label={
              restock
                ? 'Confirmo el reembolso y la reposición de inventario.'
                : 'Confirmo el reembolso sin reponer inventario.'
            }
            checked={review}
            toggle={setReview}
          />
        )}
      </fieldset>
      {action.issue && <Notice tone="danger">{action.issue}</Notice>}
    </Dialog>
  );
}

async function readRefund(client: BoundPanel['client'], id: string) {
  const { data, error, count } = await client
    .from('ledger_entries')
    .select('id,account,amount_usd', { count: 'exact' })
    .eq('order_id', id)
    .eq('account', 'buyer_refund_payable')
    .order('id')
    .range(0, 499);
  if (error || !data) throw error ?? new Error('Sin movimientos disponibles');
  return refundBalance(data, count);
}
type Balance = NonNullable<Awaited<ReturnType<typeof readRefund>>>;

export function RefundDue({ order, buyer }: Intent) {
  const [target, setTarget] = useState<(Intent & { balance: Balance }) | null>(null);
  const balance = useQuery({
    queryKey: ['admin-refund-balance', order.id, order.updated_at],
    queryFn: () => readRefund(kora().client, order.id),
  });
  const due = balance.data;
  return (
    <div className="mb-5">
      {balance.isPending ? (
        <Loading rows={2} />
      ) : balance.isError ? (
        <ErrorBox error={balance.error} onRetry={() => balance.refetch()} />
      ) : !due ? (
        <Notice tone="warning" title="Devolución pendiente">
          No pudimos comprobar el saldo completo.{' '}
          <Button variant="secondary" size="sm" onClick={() => balance.refetch()}>
            Consultar de nuevo
          </Button>
        </Notice>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
          <div className="min-w-0 flex-1 basis-56 text-sm">
            <h2 className="font-bold text-danger">Por devolver al cliente · {usd(due.amount)}</h2>
            <p className="mt-1 text-ink-2">Si ya hiciste la transferencia, regístrala con su referencia.</p>
          </div>
          <Button disabled={balance.isFetching} onClick={() => setTarget({ order, buyer, balance: due })}>
            Registrar devolución
          </Button>
        </div>
      )}
      {target && <PayoutDialog {...target} onClose={() => setTarget(null)} />}
    </div>
  );
}

function PayoutDialog({ order, buyer, balance, onClose }: Props & { balance: Balance }) {
  const toast = useToast();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [reference, setReference] = useState('');
  const [review, setReview] = useState(false);
  const n = decimalInput(amount);
  const valid = n !== null && n > 0 && n <= balance.amount;
  const enabled = valid && !!reference.trim() && Object.hasOwn(payoutMethods, method) && review;
  const action = usePanelDecision({
    enabled,
    verify: async (bound) => {
      if (!(await checkOrder(bound, order))) return false;
      const fresh = await readRefund(bound.client, order.id);
      return !!fresh && fresh.amount === balance.amount && fresh.count === balance.count && fresh.last === balance.last;
    },
    submit: (bound) =>
      run<void>(
        bound.client.rpc('record_refund_payout', {
          p_order_id: order.id,
          p_amount: n!,
          p_method: method,
          p_reference: reference.trim(),
        }),
      ),
    complete: () => {
      toast.ok('Devolución registrada por ' + usd(n!));
      onClose();
    },
    invalidate,
    staleMessage:
      'El saldo o el pedido cambió. No se registró la devolución. Revisa los movimientos antes de continuar.',
  });
  return (
    <Dialog
      open
      busy={action.pending}
      onClose={onClose}
      title="Registrar devolución al cliente"
      footer={
        <>
          <Button variant="ghost" disabled={action.pending} onClick={onClose}>
            {action.issue ? 'Cerrar y revisar' : 'Cancelar'}
          </Button>
          {!action.issue && (
            <Button disabled={!enabled} loading={action.pending} onClick={action.confirm}>
              Registrar devolución
            </Button>
          )}
        </>
      }
    >
      <fieldset className="flex min-w-0 flex-col gap-4" disabled={action.pending || !!action.issue}>
        <div className="text-sm">
          <p className="text-ink-2 [overflow-wrap:anywhere]">
            Pedido {order.number} · {buyer}
          </p>
          <p className="mt-2 font-bold">Por devolver · {usd(balance.amount)}</p>
        </div>
        <Field
          label="Monto devuelto en USD"
          hint="Equivalente en dólares, con un máximo de dos decimales."
          error={amount && !valid ? 'Ingresa un importe mayor que cero y de hasta ' + usd(balance.amount) + '.' : null}
        >
          <Input
            inputMode="decimal"
            placeholder="0,00"
            autoComplete="off"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setReview(false);
            }}
          />
        </Field>
        <Field label="Medio utilizado">
          <Select
            value={method}
            onChange={(e) => {
              setMethod(e.target.value);
              setReview(false);
            }}
          >
            <option value="">Elige el medio</option>
            {Object.entries(payoutMethods).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Referencia de la transferencia">
          <Input
            value={reference}
            autoComplete="off"
            onChange={(e) => {
              setReference(e.target.value);
              setReview(false);
            }}
          />
        </Field>
        {valid && (
          <p role="status" className="rounded-xl bg-sunken p-3 text-sm">
            Quedará por devolver <b>{usd(D(balance.amount).minus(n).toNumber())}</b>. El registro solo deja constancia
            de un pago ya realizado.
          </p>
        )}
        <Confirmation label="Ya entregué el dinero y verifiqué la referencia." checked={review} toggle={setReview} />
      </fieldset>
      {action.issue && <Notice tone="danger">{action.issue}</Notice>}
    </Dialog>
  );
}
