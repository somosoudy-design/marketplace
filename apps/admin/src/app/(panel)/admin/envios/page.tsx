'use client';
import { FLOW_LABEL, PAYMENT_STATUS_LABEL } from '@kora/core';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSteps } from '@/components/Fulfillment';
import { Pagination } from '@/components/Pagination';
import { useToast } from '@/components/toast';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  Notice,
  PageHeader,
  Table,
  Tabs,
  Td,
} from '@/components/ui';
import { ago, date, orderPayTone } from '@/lib/format';
import { useStoresIndex } from '@/lib/hooks';
import { run } from '@/lib/kora';
import { usePanelDecision } from '@/lib/panel-decision';
import { useOrderDay } from '@/lib/use-order-day';
import { usePanelTab } from '@/lib/panel-filters';
import { assignable, type Batch, type Shipment } from '@/lib/batch-review';
import { useBatches, useShipments } from './data';
import { BatchDialog } from './BatchDialog';
import { Assign } from './Assign';

export default function ShippingPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Shipping />
    </Suspense>
  );
}
function Shipping() {
  const [tab, setTab] = usePanelTab(['batches', 'unassigned', 'active'] as const);
  const [creating, create] = useState(false);
  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Lotes y envíos"
        description="Agrupa los encargos o consulta el estado de cada entrega."
        actions={
          <Button icon={Plus} onClick={() => create(true)}>
            Nuevo lote
          </Button>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'batches', label: 'Lotes' },
          { value: 'unassigned', label: 'Sin lote' },
          { value: 'active', label: 'En curso' },
        ]}
      />
      {tab === 'batches' ? (
        <Batches />
      ) : (
        <Shipments key={tab} picking={tab === 'unassigned'} newBatch={() => create(true)} />
      )}
      {creating && <CreateBatch close={() => create(false)} />}
    </>
  );
}
function Batches() {
  const { rows, q, term, typing, value, search, page, more, change } = useBatches();
  const [open, set] = useState<Batch | null>(null);
  const { label } = useSteps();
  return (
    <>
      <Input
        aria-label="Buscar lote"
        className="mb-4 max-w-sm"
        value={value}
        type="search"
        placeholder="Buscar por código de lote"
        onChange={(e) => search(e.target.value)}
      />
      <Card padded={false}>
        {typing || q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <ErrorBox error={q.error} onRetry={() => void q.refetch()} />
        ) : !rows.length ? (
          <Empty
            title={page ? 'No hay más lotes' : term ? 'No encontramos ese lote' : 'Aún no hay lotes'}
            body={term ? 'Revisa el código del lote.' : 'Crea un lote para agrupar varios encargos.'}
          />
        ) : (
          <Table head={['Lote', 'Estado', 'Entregas', 'Transporte', 'Actualizado', '']}>
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-sunken/50">
                <Td>
                  <p className="font-semibold">{b.code}</p>
                  {b.description && <p className="text-xs text-ink-2">{b.description}</p>}
                </Td>
                <Td>
                  <Badge tone="brand">{label('import_order', b.step_code)}</Badge>
                </Td>
                <Td>{b.fulfillments[0]?.count ?? 'Por revisar'}</Td>
                <Td>{[b.carrier, b.tracking_number].filter(Boolean).join(' · ') || 'Sin registrar'}</Td>
                <Td>{ago(b.updated_at)}</Td>
                <Td className="text-right">
                  <Button variant="secondary" size="sm" aria-label={'Abrir lote ' + b.code} onClick={() => set(b)}>
                    Abrir
                  </Button>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Pagination label="lotes" page={page} more={more} change={change} busy={q.isFetching || typing} />
      {open && <BatchDialog batch={open} key={open.id} close={() => set(null)} />}
    </>
  );
}

function Shipments({ picking, newBatch }: { picking: boolean; newBatch: () => void }) {
  const stores = useStoresIndex();
  const { steps, label, query } = useSteps();
  const today = useOrderDay();
  const { rows, q, typing, term, value, search, page, more, change } = useShipments(picking);
  const [items, set] = useState<Shipment[]>([]);
  const [open, setOpen] = useState(false);
  const reset = () => {
    set([]);
    setOpen(false);
  };
  const issue = q.isError || query.isError || !!stores.error;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Input
          aria-label="Buscar pedido"
          type="search"
          className="max-w-sm"
          value={value}
          onChange={(e) => search(e.target.value)}
          placeholder="Número de pedido"
        />
        {picking && !items.length && (
          <p className="text-sm text-ink-2">Selecciona encargos para asignarlos a un lote.</p>
        )}
      </div>
      {picking && items.length > 0 && (
        <div className="sticky top-16 z-10 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-2 shadow-sm">
          <Button size="sm" variant="secondary" onClick={reset}>
            Limpiar
          </Button>
          <Button
            disabled={issue || q.isFetching || query.isFetching || typing}
            size="sm"
            onClick={() => setOpen(true)}
          >
            Elegir lote ({items.length})
          </Button>
        </div>
      )}
      <Card padded={false}>
        {typing || q.isPending || query.isPending || stores.isPending ? (
          <Loading />
        ) : issue ? (
          <ErrorBox
            error={q.error ?? query.error ?? stores.error}
            onRetry={() => {
              void q.refetch();
              void query.refetch();
              void stores.refetch();
            }}
          />
        ) : !rows.length ? (
          <Empty
            title={
              page
                ? 'No hay más entregas'
                : term
                  ? 'No encontramos ese pedido'
                  : picking
                    ? 'No hay encargos sin lote'
                    : 'No hay entregas en curso'
            }
            body={term ? 'Revisa el número o busca en otra pestaña.' : undefined}
          />
        ) : (
          <Table
            head={[
              'Pedido',
              'Tienda',
              ...(picking ? [] : ['Flujo']),
              'Estado',
              'Pago',
              picking ? 'Creación' : 'Entrega estimada',
            ]}
          >
            {rows.map((f) => {
              const o = f.orders,
                late = f.eta_max_date && f.eta_max_date < today;
              return (
                <tr key={f.id} className={items.some((i) => i.id === f.id) ? 'bg-brand-soft' : 'hover:bg-sunken/50'}>
                  <Td>
                    <div className="flex items-center gap-2">
                      {picking && (
                        <>
                          {assignable(f, steps) ? (
                            <label className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2">
                              <input
                                type="checkbox"
                                className="size-5 accent-brand"
                                aria-label={'Seleccionar ' + o?.number + ' entrega ' + f.seq}
                                checked={items.some((i) => i.id === f.id)}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  set((prev) => (checked ? [...prev, f] : prev.filter((i) => i.id !== f.id)));
                                }}
                              />
                            </label>
                          ) : (
                            <span className="text-xs">Revisar pedido</span>
                          )}
                        </>
                      )}
                      <div className="min-w-0">
                        {o ? (
                          <Link
                            prefetch={false}
                            className="font-semibold text-brand"
                            href={'/admin/pedidos/ver?id=' + o.id}
                          >
                            {o.number}
                          </Link>
                        ) : (
                          'Sin pedido'
                        )}
                        <p className="text-xs text-ink-2">Entrega {f.seq}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>{stores.name(f.store_id)}</Td>
                  {!picking && <Td>{FLOW_LABEL[f.flow] ?? 'Otro'}</Td>}
                  <Td>
                    <Badge tone="brand">{label(f.flow, f.status)}</Badge>
                  </Td>
                  <Td>
                    <Badge tone={orderPayTone[o?.payment_status ?? '']}>
                      {PAYMENT_STATUS_LABEL[o?.payment_status ?? ''] ?? 'Sin confirmar'}
                    </Badge>
                  </Td>
                  {picking ? (
                    <Td>{ago(f.created_at)}</Td>
                  ) : (
                    <Td className={late ? 'font-semibold text-danger' : 'text-ink-2'}>
                      {f.eta_max_date ? date(f.eta_max_date) : 'Por definir'}
                      {late && <div className="text-xs">Fecha superada</div>}
                    </Td>
                  )}
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
      <Pagination page={page} change={change} more={more} busy={q.isFetching || typing} label="entregas" />
      {open && (
        <Assign
          rows={items}
          close={() => setOpen(false)}
          reset={reset}
          newBatch={() => {
            setOpen(false);
            newBatch();
          }}
        />
      )}
    </>
  );
}

function CreateBatch({ close }: { close: () => void }) {
  const toast = useToast();
  const [f, set] = useState({ code: '', description: '', carrier: '', tracking: '' });
  const code = f.code.trim().toUpperCase();
  const decision = usePanelDecision({
    enabled: !!code,
    invalidate: ['batches'],
    verify: async ({ client }) =>
      !(await run<{ id: string } | null>(client.from('cargo_batches').select('id').eq('code', code).maybeSingle())),
    staleMessage: 'Ya existe un lote con ese código. Búscalo antes de crear otro.',
    submit: ({ client }) =>
      run(
        client.from('cargo_batches').insert({
          code,
          description: f.description.trim() || null,
          carrier: f.carrier.trim() || null,
          tracking_number: f.tracking.trim() || null,
        }),
      ),
    complete: () => {
      toast.ok('Lote ' + code + ' creado');
      close();
    },
  });
  return (
    <Dialog
      open
      busy={decision.pending}
      onClose={close}
      title="Nuevo lote"
      footer={
        <Button disabled={!code || !!decision.issue} loading={decision.pending} onClick={decision.confirm}>
          Crear lote
        </Button>
      }
    >
      <fieldset className="grid min-w-0 gap-4" disabled={decision.pending || !!decision.issue}>
        <Field label="Código" hint="Usa un código único. Por ejemplo, MIA-26-A.">
          <Input
            autoFocus
            autoComplete="off"
            value={f.code}
            className="uppercase"
            onChange={(e) => set({ ...f, code: e.target.value })}
          />
        </Field>
        <Field label="Descripción (opcional)">
          <Input value={f.description} onChange={(e) => set({ ...f, description: e.target.value })} />
        </Field>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <Field label="Transportista (opcional)">
            <Input value={f.carrier} onChange={(e) => set({ ...f, carrier: e.target.value })} />
          </Field>
          <Field label="Guía (opcional)">
            <Input value={f.tracking} onChange={(e) => set({ ...f, tracking: e.target.value })} />
          </Field>
        </div>
        {decision.issue && <Notice tone="danger">{decision.issue}</Notice>}
      </fieldset>
    </Dialog>
  );
}
