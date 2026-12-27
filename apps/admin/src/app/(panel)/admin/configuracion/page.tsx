'use client';
import { FLOW_LABEL, INTEGRATION_LABEL } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { usePanelTab } from '@/lib/panel-filters';
import { useLeaveForm, useUnsavedDraft } from '@/components/DraftBoundary';
import { RecordReview, type ReviewInfo, type EditLine } from '@/components/ConfigReview';
import { sameConfig, type RecordData } from '@/lib/config-records';
import { methodDataError, durationText } from '@/lib/config-form';
import { Suspense, useRef, useState } from 'react';
import { CrudTable } from '@/components/Crud';
import { SettingsForms } from '@/components/Settings';
import { useToast } from '@/components/toast';
import {
  Badge,
  Button,
  Card,
  Dialog,
  ErrorBox,
  Field,
  Input,
  Loading,
  Notice,
  PageHeader,
  Tabs,
  Textarea,
  Toggle,
} from '@/components/ui';
import { integrationTone, money } from '@/lib/format';
import { useCategoriesIndex, useStoresIndex } from '@/lib/hooks';
import { db, run } from '@/lib/kora';

const tabs = ['payments', 'plans', 'commissions', 'settings'] as const;
interface Method extends RecordData {
  code: string;
  name: string;
  rail: string;
  currency: 'USD' | 'VES' | 'USDT';
  kind: 'manual' | 'automated';
  integration_status: 'live' | 'sandbox' | 'pending_credentials' | 'disabled';
  enabled: boolean;
  fee_pct: string;
  fee_fixed_usd: string;
  /** 'divisas': charged through the day's gap (docs/PRECIOS.md); 'bcv': the main price at the method's rate */
  price_basis: 'bcv' | 'divisas';
  basis_adjust_pct: string;
  min_usd: string;
  max_usd: string | null;
  quote_ttl_minutes: number;
  requires_reference: boolean;
  requires_proof: boolean;
  reference_pattern: string | null;
  instructions: Record<string, string>;
  description: string | null;
  sort: number;
}

const PCT = /^\d{1,2}([.,]\d{1,3})?$/;
const USD = /^\d{1,8}([.,]\d{1,2})?$/;
const n = (s: string) => s.trim().replace(',', '.');

export default function CommercialConfigPage() {
  // the tab can be linked (?tab=settings); reading the URL needs a Suspense boundary in the App Router
  return (
    <Suspense fallback={<Loading rows={6} />}>
      <CommercialConfig />
    </Suspense>
  );
}

function CommercialConfig() {
  const [tab, setTab] = usePanelTab(tabs);
  const leave = useLeaveForm();
  const stores = useStoresIndex();
  const cats = useCategoriesIndex();
  const defaultCommission = useQuery({
    queryKey: ['setting', 'commission.default_pct'],
    enabled: tab === 'commissions',
    queryFn: async () =>
      (await run<{ value: number }>(db('app_settings').select('value').eq('key', 'commission.default_pct').single()))
        .value,
  });

  return (
    <>
      <PageHeader
        eyebrow="Plataforma"
        title="Configuración comercial"
        description="Revisa cómo cobran las tiendas y qué opciones ve el comprador."
      />
      <div className="config-tabs">
        <Tabs
          value={tab}
          onChange={(next) => {
            if (next !== tab) leave(() => setTab(next));
          }}
          items={[
            { value: 'payments', label: 'Métodos de pago' },
            { value: 'plans', label: 'Cuotas' },
            { value: 'commissions', label: 'Comisiones' },
            { value: 'settings', label: 'Parámetros' },
          ]}
        />
      </div>
      {tab === 'payments' ? (
        <PaymentMethods />
      ) : tab === 'plans' ? (
        <CrudTable
          table="installment_plans"
          idKey="code"
          select="code, name, description, down_payment_pct, installments, interval_days, surcharge_pct, min_order_usd, allowed_flows, active, sort"
          order="sort"
          toggleKey="active"
          createLabel="Nueva modalidad"
          editTitle={(r) => `Editar «${r.name as string}»`}
          defaults={{
            down_payment_pct: '100',
            installments: '0',
            interval_days: '30',
            surcharge_pct: '0',
            min_order_usd: '0',
            allowed_flows: ['local_stock', 'import_order', 'seller_shipping'],
            active: false,
            sort: '10',
          }}
          fields={[
            { key: 'name', label: 'Nombre visible', type: 'text', required: true },
            {
              key: 'code',
              label: 'Código interno',
              type: 'text',
              required: true,
              createOnly: true,
              hint: 'Minúsculas, números y guion bajo.',
            },
            {
              key: 'down_payment_pct',
              label: 'Pago inicial (%)',
              type: 'decimal',
              required: true,
              hint: '100 = pago completo.',
            },
            { key: 'installments', label: 'Cuotas posteriores', type: 'int', required: true },
            { key: 'interval_days', label: 'Días entre cuotas', type: 'int', required: true },
            {
              key: 'surcharge_pct',
              label: 'Recargo (%)',
              type: 'decimal',
              required: true,
              hint: 'Solo si existe un recargo acordado. 0 si no aplica.',
            },
            { key: 'min_order_usd', label: 'Pedido mínimo (USD)', type: 'decimal', required: true },
            { key: 'sort', label: 'Orden', type: 'int', required: true },
            {
              key: 'allowed_flows',
              label: 'Disponible para',
              type: 'checks',
              options: Object.entries(FLOW_LABEL).map(([value, label]) => ({ value, label })),
              required: true,
            },
            { key: 'description', label: 'Descripción para el comprador', type: 'textarea', nullable: true },
          ]}
          validate={(v) => {
            if (v.code !== undefined && !/^[a-z0-9_]{2,40}$/.test(String(v.code)))
              return 'El código solo admite minúsculas, números y guion bajo.';
            const down = Number(v.down_payment_pct);
            if (down > 100) return 'El pago inicial no puede superar el 100 %.';
            if (down === 100 && Number(v.installments) !== 0)
              return 'Con pago inicial del 100 % no hay cuotas posteriores.';
            if (down < 100 && Number(v.installments) < 1) return 'Indica cuántas cuotas cubren el resto.';
            if (Number(v.interval_days) < 1 || Number(v.interval_days) > 120)
              return 'El intervalo debe ser de 1 a 120 días.';
            if (Number(v.surcharge_pct) > 100) return 'El recargo no puede superar el 100 %.';
            if (Number(v.installments) > 24) return 'Máximo 24 cuotas.';
            return null;
          }}
          columns={[
            {
              label: 'Modalidad',
              render: (r) => (
                <>
                  <span className="font-semibold">{r.name as string}</span>
                  <span className="block text-[12px] text-ink-3">{r.code as string}</span>
                </>
              ),
            },
            {
              label: 'Estructura',
              render: (r) =>
                Number(r.down_payment_pct) === 100
                  ? 'Pago completo'
                  : `${Number(r.down_payment_pct)} % inicial + ${r.installments} cuota${r.installments === 1 ? '' : 's'} cada ${r.interval_days} días`,
            },
            { label: 'Recargo', render: (r) => `${Number(r.surcharge_pct)} %`, className: 'tabular' },
            { label: 'Mínimo', render: (r) => money(r.min_order_usd as string, 'USD'), className: 'tabular' },
            {
              label: 'Disponible para',
              render: (r) => (r.allowed_flows as string[]).map((f) => FLOW_LABEL[f]).join(', '),
              className: 'text-[13px] text-ink-2',
            },
          ]}
          footer="Las cuotas se calculan en USD. Cada cuota se convierte a bolívares con la tasa del día en que se paga."
        />
      ) : tab === 'commissions' ? (
        <CrudTable
          table="commission_rules"
          select="id, store_id, category_id, rate_pct, active, note"
          order="rate_pct"
          toggleKey="active"
          createLabel="Nueva regla"
          defaults={{ active: true }}
          fields={[
            {
              key: 'store_id',
              label: 'Tienda',
              type: 'select',
              options: stores.list.filter((s) => s.kind === 'seller').map((s) => ({ value: s.id, label: s.name })),
              nullable: true,
            },
            {
              key: 'category_id',
              label: 'Categoría',
              type: 'select',
              options: cats.list.map((c) => ({ value: c.id, label: c.name })),
              nullable: true,
            },
            { key: 'rate_pct', label: 'Comisión (%)', type: 'decimal', required: true },
            {
              key: 'note',
              label: 'Nota interna',
              type: 'text',
              nullable: true,
              hint: 'Por ejemplo, acuerdo firmado el 1 de octubre.',
            },
          ]}
          validate={(v) =>
            !v.store_id && !v.category_id
              ? 'Elige una tienda, una categoría o ambas. La comisión general está en Parámetros.'
              : Number(v.rate_pct) > 60
                ? 'La comisión no puede superar el 60 %.'
                : null
          }
          columns={[
            {
              label: 'Aplica a',
              render: (r) => (
                <span className="font-semibold">
                  {[
                    r.store_id ? stores.name(r.store_id as string) : null,
                    r.category_id ? cats.name(r.category_id as string) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              ),
            },
            { label: 'Comisión', render: (r) => `${Number(r.rate_pct)} %`, className: 'tabular' },
            { label: 'Nota', render: (r) => (r.note as string) ?? '—', className: 'text-[13px] text-ink-2' },
          ]}
          footer={
            <>
              {defaultCommission.isError ? (
                <button className="min-h-11 font-semibold text-brand" onClick={() => defaultCommission.refetch()}>
                  Volver a consultar la comisión general
                </button>
              ) : (
                <strong>Comisión general de {defaultCommission.data ?? '…'} %.</strong>
              )}{' '}
              Se usa la regla más específica al confirmar el pedido. Primero tienda y categoría, luego tienda y por
              último categoría.
            </>
          }
        />
      ) : (
        <SettingsForms />
      )}
    </>
  );
}

const instructionRows = (m: Method) => Object.entries(m.instructions ?? {}).map(([k, v]) => ({ k, v: String(v) }));

function PaymentMethods() {
  const [toggling, setToggling] = useState<Method | null>(null);
  const toast = useToast();
  const [editing, setEditing] = useState<Method | null>(null);
  const list = useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => run<Method[]>(db('payment_methods').select('*').order('sort')),
  });

  if (list.isPending) return <Loading />;
  if (list.isError) return <ErrorBox error={list.error} onRetry={() => list.refetch()} />;
  if (!list.data.length)
    return (
      <Notice tone="info" title="Aún no hay métodos de pago">
        Los métodos configurados aparecerán aquí con sus requisitos y límites.
      </Notice>
    );
  const demoData = list.data.some(
    (m) => m.enabled && Object.values(m.instructions ?? {}).some((v) => /demostraci|ficticio|demo/i.test(String(v))),
  );

  return (
    <>
      {demoData ? (
        <div className="mb-4">
          <Notice tone="warning" title="Hay métodos activos con datos de pago ficticios">
            Reemplaza las cuentas de demostración por las reales de la empresa antes de recibir pagos.
          </Notice>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {list.data.map((m) => {
          const automatedBlocked = m.kind === 'automated' && !['live', 'sandbox'].includes(m.integration_status);
          const manualBlocked = m.kind === 'manual' && !!methodDataError(instructionRows(m), true);
          const blocked = !m.enabled && (automatedBlocked || manualBlocked);
          return (
            <Card key={m.code} className={!m.enabled ? 'border-dashed' : undefined}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-xl font-semibold [overflow-wrap:anywhere]">{m.name}</p>
                  <p className="mt-0.5 text-[13px] text-ink-3">
                    {m.currency} · {m.kind === 'manual' ? 'Verificación manual' : 'Pasarela del proveedor'}
                  </p>
                </div>
                <Toggle
                  checked={m.enabled}
                  disabled={blocked}
                  label={`Ofrecer ${m.name}`}
                  onChange={() => setToggling(m)}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={integrationTone[m.integration_status]}>{INTEGRATION_LABEL[m.integration_status]}</Badge>
                {m.enabled ? <Badge tone="success">Visible al pagar</Badge> : <Badge>Oculto</Badge>}
                {m.requires_proof ? <Badge tone="info">Pide comprobante</Badge> : null}
                {m.currency !== 'VES' ? (
                  m.price_basis === 'divisas' ? (
                    <Badge tone="success">Precio en divisas (brecha del día)</Badge>
                  ) : (
                    <Badge>Precio principal, sin descuento</Badge>
                  )
                ) : null}
              </div>
              {m.description ? <p className="mt-3 text-sm text-ink-2">{m.description}</p> : null}
              <dl className="method-info">
                <div>
                  <dt className="text-ink-3">Comisión</dt>
                  <dd className="tabular font-semibold">
                    {Number(m.fee_pct)} %{Number(m.fee_fixed_usd) ? ` + ${money(m.fee_fixed_usd, 'USD')}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-3">Límites</dt>
                  <dd className="tabular font-semibold">
                    {money(m.min_usd, 'USD')} – {m.max_usd != null ? money(m.max_usd, 'USD') : 'sin tope'}
                  </dd>
                </div>
                <div>
                  <dt>Vigencia</dt>
                  <dd>{durationText(m.quote_ttl_minutes)}</dd>
                </div>
              </dl>
              {automatedBlocked ? (
                <p className="mt-3 text-[13px] text-ink-3">
                  La conexión con el proveedor aún no está lista para ofrecer este método.
                </p>
              ) : null}
              {manualBlocked ? (
                <p className="mt-3 text-sm text-warning">
                  Revisa y completa los datos de cobro antes de ofrecer este método.
                </p>
              ) : null}
              <div className="mt-4 flex justify-end">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Pencil}
                  aria-label={'Editar ' + m.name}
                  onClick={() => setEditing(m)}
                >
                  Editar
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      {toggling && (
        <RecordReview
          info={{
            title: toggling.enabled ? '¿Ocultar al pagar?' : '¿Mostrar al pagar?',
            subject: toggling.name,
            detail: toggling.enabled
              ? 'Los compradores dejarán de ver este método en las próximas compras.'
              : 'Los compradores podrán elegir este método cuando el pedido cumpla los límites.',
            lines: [
              {
                label: 'Disponibilidad',
                before: toggling.enabled ? 'Visible' : 'Oculto',
                after: toggling.enabled ? 'Oculto' : 'Visible',
              },
            ],
            action: toggling.enabled ? 'Ocultar' : 'Mostrar',
            danger: toggling.enabled,
          }}
          change={{
            table: 'payment_methods',
            idKey: 'code',
            select: '*',
            row: toggling,
            values: { enabled: !toggling.enabled },
          }}
          back={() => setToggling(null)}
          blocked={() => setToggling(null)}
          done={() => {
            setToggling(null);
            toast.ok('Disponibilidad actualizada');
          }}
        />
      )}
      {editing ? <MethodDialog key={editing.code} method={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function MethodDialog({ method: m, onClose }: { method: Method; onClose: () => void }) {
  const leave = useLeaveForm();
  const top = useRef<HTMLDivElement>(null);
  const [review, setReview] = useState<{ info: ReviewInfo; values: RecordData } | null>(null);
  const [locked, setLocked] = useState(false);
  const toast = useToast();
  const [initial] = useState(() => ({
    name: m.name,
    description: m.description ?? '',
    fee_pct: String(Number(m.fee_pct)),
    fee_fixed_usd: String(Number(m.fee_fixed_usd)),
    min_usd: String(Number(m.min_usd)),
    max_usd: m.max_usd != null ? String(Number(m.max_usd)) : '',
    ttl: String(m.quote_ttl_minutes),
    requires_reference: m.requires_reference,
    requires_proof: m.requires_proof,
    reference_pattern: m.reference_pattern ?? '',
    divisas: m.price_basis === 'divisas',
    adjust: String(Number(m.basis_adjust_pct ?? 0)),
  }));
  const [f, setF] = useState(initial);
  const [rows, setRows] = useState(() => instructionRows(m));
  const dirty = !sameConfig(f, initial) || !sameConfig(rows, instructionRows(m));
  useUnsavedDraft(dirty && !locked);
  const close = () => (dirty && !locked ? leave(onClose) : onClose());
  const [error, setError] = useState<string | null>(null);

  function warn(message: string, field?: string) {
    setError(message);
    requestAnimationFrame(() => {
      const target = top.current?.querySelector<HTMLElement>(field ? '[name="' + field + '"]' : '[role="alert"]');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'center' });
    });
  }
  function prepare() {
    if (locked || review) return;
    const ttl = Number(f.ttl);
    if (f.name.trim().length < 2) return warn('Escribe un nombre.');
    if (!/^\d{1,4}$/.test(f.ttl.trim()) || ttl < 5 || ttl > 4320)
      return warn('La vigencia debe estar entre 5 y 4320 minutos.');
    if (!PCT.test(n(f.fee_pct)) || Number(n(f.fee_pct)) > 20) return warn('La comisión debe estar entre 0 y 20 %.');
    if (!USD.test(n(f.fee_fixed_usd)) || !USD.test(n(f.min_usd)) || (f.max_usd.trim() && !USD.test(n(f.max_usd))))
      return warn('Revisa los montos en USD. Usa hasta dos decimales.');
    if (f.max_usd.trim() && Number(n(f.max_usd)) <= Number(n(f.min_usd)))
      return warn('El máximo debe ser mayor que el mínimo.');
    if (
      m.currency !== 'VES' &&
      (!/^-?\d{1,2}([.,]\d{1,2})?$/.test(f.adjust.trim()) || Math.abs(Number(n(f.adjust))) > 20)
    )
      return warn('El ajuste del precio en divisas debe estar entre -20 y 20 %.');
    if (m.kind === 'manual') {
      const dataError = methodDataError(rows, m.enabled);
      if (dataError) return warn(dataError);
      if (f.reference_pattern.trim()) {
        try {
          new RegExp(f.reference_pattern.trim());
        } catch {
          return warn('El formato de referencia no es una expresión válida.');
        }
      }
    }
    const values: RecordData = {};
    const lines: EditLine[] = [];
    function add(
      key: string,
      label: string,
      value: unknown,
      format: (v: unknown) => string = (v) => (v == null ? 'Sin definir' : String(v)),
    ) {
      const before = m[key];
      if (sameConfig(before, value) || (before != null && typeof value === 'number' && Number(before) === value))
        return;
      lines.push({ label, before: format(before), after: format(value) });
      values[key] = value;
    }
    const usd = (v: unknown) => (v == null ? 'Sin tope' : money(v as number, 'USD'));
    const percent = (v: unknown) => String(v).replace('.', ',') + ' %';
    const yn = (v: unknown) => (v ? 'Sí' : 'No');
    add('name', 'Nombre', f.name.trim());
    add('description', 'Descripción', f.description.trim() || null);
    add('fee_pct', 'Comisión', Number(n(f.fee_pct)), percent);
    add('fee_fixed_usd', 'Comisión fija', Number(n(f.fee_fixed_usd)), usd);
    add('min_usd', 'Monto mínimo', Number(n(f.min_usd)), usd);
    add('max_usd', 'Monto máximo', f.max_usd.trim() ? Number(n(f.max_usd)) : null, usd);
    add('quote_ttl_minutes', 'Vigencia', ttl, (v) => durationText(Number(v)));
    if (m.kind === 'manual') {
      add('requires_reference', 'Pedir referencia', f.requires_reference, yn);
      add('requires_proof', 'Pedir comprobante', f.requires_proof, yn);
      add('reference_pattern', 'Formato de referencia', f.reference_pattern.trim() || null);
      const instructions = Object.fromEntries(rows.map((r) => [r.k.trim(), r.v.trim()]));
      if (!sameConfig(m.instructions, instructions)) {
        values.instructions = instructions;
        for (const key of new Set([...Object.keys(m.instructions ?? {}), ...Object.keys(instructions)])) {
          const has = Object.hasOwn(instructions, key),
            had = Object.hasOwn(m.instructions ?? {}, key);
          if (has && had && m.instructions[key] === instructions[key]) continue;
          lines.push({
            label: 'Datos de cobro · ' + key,
            after: has ? (had ? 'Se actualizará' : 'Se agregará') : 'Se quitará',
          });
        }
      }
    }
    if (m.currency !== 'VES') {
      add('price_basis', 'Precio', f.divisas ? 'divisas' : 'bcv', (v) =>
        v === 'divisas' ? 'En divisas' : 'Principal',
      );
      if (f.divisas) add('basis_adjust_pct', 'Ajuste', Number(n(f.adjust)), percent);
    }
    if (!lines.length) return warn('No hay cambios para guardar.');
    setError(null);
    setReview({
      info: {
        title: 'Revisar método',
        subject: m.name,
        detail: m.enabled
          ? 'Está visible al pagar. Los cambios afectarán las próximas compras.'
          : 'El método seguirá oculto al pagar.',
        lines,
      },
      values,
    });
  }
  return (
    <>
      <Dialog
        open
        onClose={close}
        title={`Editar ${m.name}`}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              {locked ? 'Cerrar ficha' : 'Cancelar'}
            </Button>
            {!locked && (
              <Button disabled={!dirty} onClick={prepare}>
                Revisar
              </Button>
            )}
          </>
        }
      >
        <div ref={top} className="method-form flex flex-col gap-5" onChangeCapture={() => setError(null)}>
          {error && (
            <p tabIndex={-1} role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          )}
          {locked && (
            <p role="alert" className="text-sm text-danger">
              Vuelve a consultar el método antes de intentar otro cambio.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre visible">
              <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </Field>
            <Field label="Vigencia del monto (minutos)" hint="Tras este tiempo el comprador debe recotizar.">
              <Input
                inputMode="numeric"
                className="tabular"
                value={f.ttl}
                onChange={(e) => setF({ ...f, ttl: e.target.value })}
              />
            </Field>
            <Field label="Descripción para el comprador" className="sm:col-span-2">
              <Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            </Field>
            <Field label="Comisión del método (%)" hint="Se suma al monto a pagar. 0 si no aplica.">
              <Input
                inputMode="decimal"
                className="tabular"
                value={f.fee_pct}
                onChange={(e) => setF({ ...f, fee_pct: e.target.value })}
              />
            </Field>
            <Field label="Comisión fija (USD)">
              <Input
                inputMode="decimal"
                className="tabular"
                value={f.fee_fixed_usd}
                onChange={(e) => setF({ ...f, fee_fixed_usd: e.target.value })}
              />
            </Field>
            <Field label="Monto mínimo (USD)">
              <Input
                inputMode="decimal"
                className="tabular"
                value={f.min_usd}
                onChange={(e) => setF({ ...f, min_usd: e.target.value })}
              />
            </Field>
            <Field label="Monto máximo (USD)" hint="Déjalo vacío si no hay tope.">
              <Input
                inputMode="decimal"
                className="tabular"
                value={f.max_usd}
                onChange={(e) => setF({ ...f, max_usd: e.target.value })}
              />
            </Field>
          </div>
          {m.currency !== 'VES' ? (
            <div className="grid gap-3 rounded-[14px] border border-line p-3.5 sm:grid-cols-[1fr_200px]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink-2">Cobrar el precio en divisas</p>
                  <p className="text-[13px] text-ink-3">
                    Al activarlo se usa el precio en divisas con el ajuste indicado. Si lo desactivas se cobra el precio
                    principal.
                  </p>
                </div>
                <Toggle
                  checked={f.divisas}
                  label="Cobrar el precio en divisas"
                  onChange={(v) => setF({ ...f, divisas: v })}
                />
              </div>
              <Field
                label="Ajuste sobre el precio en divisas (%)"
                hint="Usa 0 para mantener el precio en divisas. Un ajuste positivo lo aumenta."
              >
                <Input
                  inputMode="decimal"
                  className="tabular"
                  disabled={!f.divisas}
                  value={f.adjust}
                  onChange={(e) => setF({ ...f, adjust: e.target.value })}
                />
              </Field>
            </div>
          ) : null}
          {m.kind === 'manual' ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-[14px] border border-line px-3.5 py-2.5">
                  <span className="text-sm font-semibold text-ink-2">Pedir número de referencia</span>
                  <Toggle
                    checked={f.requires_reference}
                    label="Pedir número de referencia"
                    onChange={(v) => setF({ ...f, requires_reference: v })}
                  />
                </div>
                <div className="flex items-center justify-between rounded-[14px] border border-line px-3.5 py-2.5">
                  <span className="text-sm font-semibold text-ink-2">Pedir comprobante</span>
                  <Toggle
                    checked={f.requires_proof}
                    label="Pedir comprobante"
                    onChange={(v) => setF({ ...f, requires_proof: v })}
                  />
                </div>
                <Field
                  label="Formato de la referencia (expresión regular)"
                  hint="Ejemplo opcional ^[0-9]{4,20}$"
                  className="sm:col-span-2"
                >
                  <Input
                    className="font-mono text-[13px]"
                    value={f.reference_pattern}
                    onChange={(e) => setF({ ...f, reference_pattern: e.target.value })}
                  />
                </Field>
              </div>
              <section>
                <div className="mb-2 flex flex-wrap gap-2 items-center justify-between">
                  <h3 className="text-sm font-bold">Datos de pago que ve el comprador</h3>
                  <Button size="sm" variant="ghost" icon={Plus} onClick={() => setRows([...rows, { k: '', v: '' }])}>
                    Agregar dato
                  </Button>
                </div>
                <p className="mb-3 text-[13px] text-ink-3">
                  Agrega solo los datos para recibir el pago. Nunca incluyas contraseñas o claves privadas.
                </p>
                {!rows.length ? (
                  <Notice tone="warning">Agrega los datos de cobro para poder activar el método.</Notice>
                ) : (
                  <div className="flex flex-col gap-2">
                    {rows.map((r, i) => (
                      <div key={i} className="method-instruction">
                        <label>
                          Nombre del dato
                          <Input
                            aria-label={`Dato ${i + 1}`}
                            placeholder="titular"
                            value={r.k}
                            onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))}
                          />
                        </label>
                        <label>
                          Valor
                          <Input
                            aria-label={`Valor ${i + 1}`}
                            value={r.v}
                            onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))}
                          />
                        </label>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Trash2}
                          aria-label={`Quitar dato ${i + 1}`}
                          onClick={() => setRows(rows.filter((_, j) => j !== i))}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <Notice tone="info" title={INTEGRATION_LABEL[m.integration_status]}>
              El proveedor confirma los cobros automáticamente. La integración se configura en el servidor.
            </Notice>
          )}
        </div>
      </Dialog>
      {review && (
        <RecordReview
          info={review.info}
          change={{ table: 'payment_methods', select: '*', idKey: 'code', row: m, values: review.values }}
          back={() => setReview(null)}
          blocked={() => {
            setReview(null);
            setLocked(true);
          }}
          done={() => {
            toast.ok('Método actualizado');
            onClose();
          }}
        />
      )}
    </>
  );
}
