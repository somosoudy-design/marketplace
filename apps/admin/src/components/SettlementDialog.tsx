'use client';
import { useState } from 'react';
import { useToast } from './toast';
import { Button, Dialog, Field, Input, Notice, Select, Textarea } from './ui';
import { payoutMethods, payoutFields, type Payout } from './Payouts';
import { useAuth } from '@/lib/auth';
import { dateTime, money } from '@/lib/format';
import { run } from '@/lib/kora';
import { usePanelDecision } from '@/lib/panel-decision';
import { cents, payoutAmount, readBalance, sameBalance, type Balance } from '@/lib/settlement';

type Store = { storeId: string; name: string; slug: string };
export type SettlementAction = Store &
  ({ kind: 'schedule' | 'adjust'; balance: Balance } | { kind: 'paid' | 'cancel'; payout: Payout });

const heading = {
  schedule: 'Programar pago',
  adjust: 'Ajustar saldo',
  paid: 'Registrar pago',
  cancel: 'Anular liquidación',
};
const result = {
  schedule: 'Pago programado',
  adjust: 'Ajuste registrado',
  paid: 'Pago registrado',
  cancel: 'Liquidación anulada',
};

export function SettlementDialog({ action, onClose }: { action: SettlementAction; onClose: () => void }) {
  const { kind, storeId, name, slug } = action;
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [raw, setRaw] = useState('');
  const [direction, setDirection] = useState('');
  const [note, setNote] = useState('');
  const [method, setMethod] = useState('');
  const [reference, setReference] = useState('');
  const [checked, setChecked] = useState(false);
  const balance = 'balance' in action ? action.balance : null;
  const p = 'payout' in action ? action.payout : null;
  const adjustment = kind === 'adjust';
  const paid = kind === 'paid';
  const cancel = kind === 'cancel';
  const mode = !adjustment ? 'schedule' : direction === 'debit' ? 'debit' : 'credit';
  const parsed = balance ? payoutAmount(raw, mode, balance) : null;
  const amount = parsed?.amount;
  const memo = note.trim();
  const ref = reference.trim();
  const projected = balance && amount != null ? (cents(balance.available_usd) + cents(amount)) / 100 : null;
  const validPayout =
    p &&
    p.status === 'draft' &&
    p.store_id === storeId &&
    Number(p.amount_usd) > 0 &&
    Number.isFinite(Number(p.amount_usd));
  const allowed =
    isAdmin &&
    !!storeId &&
    (balance
      ? amount != null && (!adjustment || (!!memo && ['credit', 'debit'].includes(direction)))
      : !!validPayout && (cancel || (paid && !!ref && Object.hasOwn(payoutMethods, method))));
  const enabled = allowed && (cancel || checked);
  const decision = usePanelDecision({
    enabled,
    invalidate: ['balance', 'payouts', 'seller-dashboard', 'admin-dashboard', 'stores-index', 'audit'],
    verify: async (bound) => {
      const current = await run<{ id: string; kind: string; name: string; slug: string } | null>(
        bound.client.from('stores').select('id,kind,name,slug').eq('id', storeId).maybeSingle(),
      );
      if (
        !current ||
        current.kind !== 'seller' ||
        current.id !== storeId ||
        current.name !== name ||
        current.slug !== slug
      )
        return false;
      if (balance) return sameBalance(balance, readBalance(await bound.api.seller.balance(storeId)));
      if (!p) return false;
      const latest = await run<Payout | null>(
        bound.client.from('payouts').select(payoutFields).eq('id', p.id).maybeSingle(),
      );
      return (
        !!latest &&
        latest.status === 'draft' &&
        (['store_id', 'id', 'amount_usd', 'created_at', 'reference', 'method', 'notes', 'paid_at'] as const).every(
          (k) => latest[k] === p[k],
        )
      );
    },
    submit: async (bound) => {
      if (kind === 'cancel' && p) return run<void>(bound.client.rpc('cancel_payout', { p_payout_id: p.id }));
      if (kind === 'paid' && p) return bound.api.admin.markPayoutPaid(p.id, method, ref);
      if (amount == null || !balance) throw new Error('Monto inválido');
      const id = adjustment
        ? await run<string>(
            bound.client.rpc('post_adjustment', { p_store_id: storeId, p_amount: amount, p_memo: memo }),
          )
        : await bound.api.admin.createPayout(storeId, amount, memo || undefined);
      if (!id || typeof id !== 'string') throw new Error('Sin referencia del registro');
    },
    complete: () => {
      toast.ok(result[kind] + ' · ' + name);
      onClose();
    },
    staleMessage:
      'Cambió la tienda, su saldo o la liquidación. No se envió la operación. Vuelve a la lista actualizada.',
  });
  const confirmText =
    kind === 'schedule'
      ? 'Programar pago'
      : cancel
        ? 'Anular liquidación'
        : paid
          ? 'Registrar pago'
          : direction === 'debit'
            ? 'Descontar'
            : direction === 'credit'
              ? 'Acreditar'
              : 'Registrar ajuste';
  return (
    <Dialog
      open
      busy={decision.pending}
      title={heading[kind]}
      onClose={onClose}
      footer={
        decision.issue ? (
          <Button onClick={onClose}>Volver a la lista</Button>
        ) : (
          <div className="settlement-actions">
            <Button variant="ghost" disabled={decision.pending} onClick={onClose}>
              {cancel ? 'Conservar' : 'Volver'}
            </Button>
            <Button
              variant={cancel || direction === 'debit' ? 'danger' : 'primary'}
              loading={decision.pending}
              disabled={!enabled}
              onClick={decision.confirm}
            >
              {confirmText}
            </Button>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-4 [overflow-wrap:anywhere]">
        <div className="rounded-xl bg-sunken p-3">
          <p className="text-sm font-bold">{name}</p>
          <p className="text-xs text-ink-2">{slug}</p>
          {p ? (
            <>
              <p className="mt-1 text-xl font-bold tabular">{money(p.amount_usd, 'USD')}</p>
              <p className="text-sm text-ink-2">Programada el {dateTime(p.created_at)}</p>
              {p.notes && <p className="text-sm">{p.notes}</p>}
            </>
          ) : balance ? (
            <div className="mt-2 text-sm">
              <p>
                {adjustment ? 'Saldo contable' : 'Por programar'}{' '}
                <strong className="tabular">
                  {money(adjustment ? balance.available_usd : balance.free_usd, 'USD')}
                </strong>
              </p>
              <p className="text-ink-2">Ya programado {money(balance.scheduled_usd, 'USD')}</p>
            </div>
          ) : null}
        </div>
        {decision.issue ? (
          <div role="alert">
            <Notice tone="warning">{decision.issue}</Notice>
          </div>
        ) : (
          <>
            {cancel ? (
              <Notice tone="warning">
                Se liberará el monto programado. Conserva la liquidación si ya hiciste el pago o estás comprobando la
                transferencia.
              </Notice>
            ) : null}
            {balance && (
              <>
                {adjustment && (
                  <Field label="Tipo de ajuste">
                    <Select
                      value={direction}
                      disabled={decision.pending}
                      onChange={(e) => {
                        setDirection(e.target.value);
                        setChecked(false);
                      }}
                    >
                      <option value="">Elige el tipo</option>
                      <option value="credit">Acreditar</option>
                      <option value="debit">Descontar</option>
                    </Select>
                  </Field>
                )}
                <Field
                  label="Monto en USD"
                  hint="Usa coma o punto para los decimales."
                  error={raw ? parsed?.error : null}
                >
                  <Input
                    autoComplete="off"
                    inputMode="decimal"
                    placeholder="0,00"
                    disabled={decision.pending}
                    value={raw}
                    onChange={(e) => {
                      setRaw(e.target.value);
                      setChecked(false);
                    }}
                  />
                </Field>
                {kind === 'schedule' && (
                  <div className="-my-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={decision.pending}
                      onClick={() => {
                        setRaw(balance.free_usd.toFixed(2).replace('.', ','));
                        setChecked(false);
                      }}
                    >
                      Usar todo lo disponible
                    </Button>
                  </div>
                )}
                <Field
                  label={adjustment ? 'Motivo del ajuste' : 'Nota para el vendedor (opcional)'}
                  hint={adjustment ? 'El motivo quedará en auditoría.' : 'El vendedor podrá leerla en su balance.'}
                >
                  <Textarea
                    rows={2}
                    disabled={decision.pending}
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      setChecked(false);
                    }}
                  />
                </Field>
                {adjustment && direction && projected != null && (
                  <Notice tone={projected < balance.scheduled_usd ? 'warning' : 'info'}>
                    El saldo quedaría en <strong>{money(projected, 'USD')}</strong>.{' '}
                    {projected < balance.scheduled_usd
                      ? 'Revisa el saldo y los pagos ya programados antes de continuar.'
                      : ''}
                  </Notice>
                )}
              </>
            )}
            {paid && (
              <>
                <Notice tone="warning">
                  Registra el pago después de realizarlo. El importe se descontará del saldo de la tienda.
                </Notice>
                <Field label="Medio de pago">
                  <Select
                    disabled={decision.pending}
                    value={method}
                    onChange={(e) => {
                      setMethod(e.target.value);
                      setChecked(false);
                    }}
                  >
                    <option value="">Elige el medio</option>
                    {Object.entries(payoutMethods).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Referencia">
                  <Input
                    autoComplete="off"
                    disabled={decision.pending}
                    value={reference}
                    onChange={(e) => {
                      setReference(e.target.value);
                      setChecked(false);
                    }}
                  />
                </Field>
              </>
            )}
            {!cancel && allowed && (
              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[12px] bg-sunken p-3 text-sm font-semibold">
                <input
                  className="mt-0.5 size-5 shrink-0 accent-brand"
                  type="checkbox"
                  checked={checked}
                  disabled={decision.pending}
                  onChange={(e) => setChecked(e.target.checked)}
                />
                <span>
                  {paid && p
                    ? `Ya pagué ${money(p.amount_usd, 'USD')} a ${name} por ${payoutMethods[method]}, con referencia ${ref}.`
                    : amount != null
                      ? `${adjustment ? (direction === 'debit' ? 'Descontar' : 'Acreditar') : 'Programar'} ${money(Math.abs(amount), 'USD')} ${kind === 'schedule' ? 'para' : 'a'} ${name}.`
                      : ''}
                </span>
              </label>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
