'use client';
import { PAYMENT_STATUS_LABEL } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useSteps } from '@/components/Fulfillment';
import {
  Badge,
  Button,
  Dialog,
  Empty,
  ErrorBox,
  Field,
  Loading,
  Notice,
  Select,
  Table,
  Td,
  Textarea,
} from '@/components/ui';
import { dateTime, orderPayTone } from '@/lib/format';
import { useStoresIndex } from '@/lib/hooks';
import { kora } from '@/lib/kora';
import { usePanelDecision } from '@/lib/panel-decision';
import { availableBatch, laterSteps, outcome, type Batch } from '@/lib/batch-review';
import { group, refreshShipments, verify } from './data';

type Result = { updated: number; skipped: { fulfillment_id: string; reason: string }[] };
export function BatchDialog({ batch, close }: { batch: Batch; close: () => void }) {
  const { steps, label, query } = useSteps();
  const stores = useStoresIndex();
  const items = useQuery({
    queryKey: ['batch-items', batch.id, batch.updated_at, batch.fulfillments[0]?.count],
    queryFn: () => group(kora().client, batch),
    retry: false,
  });
  const [next, setNext] = useState('');
  const [note, setNote] = useState('');
  const [consent, review] = useState<{ steps: typeof steps; items: typeof items.data } | null>(null);
  // A background refresh that replaces the reviewed rows must clear consent.
  const reviewed = !!consent && consent.items === items.data && consent.steps === steps;
  const [result, done] = useState<Result | null>(null);
  const rows = items.data ?? [];
  const options = laterSteps(steps, batch.step_code);
  const target = options.find((s) => s.code === next);
  const display = rows.map((f) => ({ f, status: target ? outcome(f, steps, target) : null }));
  const advances = display.filter((d) => d.status === 'advance').length;
  const waits = display.filter((d) => d.status === 'wait').length;
  const unknown = display.some((d) => d.status === 'unknown');
  const stable = !query.isError && !items.isError && !stores.error && !query.isFetching && !items.isFetching;
  const decision = usePanelDecision({
    enabled: stable && !!target && !!advances && !unknown && reviewed && !result,
    verify: (bound) => verify(bound, batch, steps, rows, 'advance'),
    submit: ({ api }) => api.admin.updateBatch(batch.id, target!.code, note.trim() || undefined),
    invalidate: refreshShipments,
    complete: done,
  });
  const { issue, pending } = decision;
  const failed = query.isError || items.isError || !!stores.error;
  const ready = !!target && stable && !unknown && !!advances;
  return (
    <Dialog
      open
      busy={pending}
      wide
      onClose={close}
      title={'Lote ' + batch.code}
      footer={
        issue || result ? (
          <Button onClick={close}>Volver a lotes</Button>
        ) : rows.length && options.length && !failed ? (
          <Button loading={pending} disabled={!ready || !reviewed} onClick={decision.confirm}>
            Avanzar lote
          </Button>
        ) : undefined
      }
    >
      <div className="grid min-w-0 gap-4">
        {result ? (
          <>
            <Notice
              title={'Lote actualizado · ' + label('import_order', next)}
              tone={result.updated === advances && result.skipped.length === waits ? 'success' : 'warning'}
            >
              Avanzaron {result.updated}. Pendientes de pago {result.skipped.length}.
              {result.updated !== advances || result.skipped.length !== waits
                ? ' El resultado cambió. Revisa las entregas del lote.'
                : null}
            </Notice>
            {result.skipped.length > 0 && (
              <div>
                <h3 className="font-semibold">Pendientes de pago</h3>
                <ul className="divide-y divide-line">
                  {result.skipped.map((s) => {
                    const f = rows.find((x) => x.id === s.fulfillment_id);
                    return (
                      <li key={s.fulfillment_id} className="py-2">
                        {f?.orders ? (
                          <Link
                            prefetch={false}
                            href={'/admin/pedidos/ver?id=' + f.order_id}
                            className="font-semibold text-brand"
                          >
                            {f.orders.number} · Entrega {f.seq}
                          </Link>
                        ) : (
                          'Revisar la lista actualizada'
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone="brand">{label('import_order', batch.step_code)}</Badge>
              <span className="text-ink-2">Creado el {dateTime(batch.created_at)}</span>
            </div>
            {issue && <Notice tone="danger">{issue}</Notice>}
            {items.isPending || query.isPending || stores.isPending ? (
              <Loading />
            ) : failed ? (
              <ErrorBox
                error={items.error ?? query.error ?? stores.error}
                onRetry={() => {
                  void items.refetch();
                  void query.refetch();
                  void stores.refetch();
                }}
              />
            ) : !rows.length ? (
              <Empty title="Este lote aún está vacío" body="Elige los encargos en Sin lote para empezar." />
            ) : (
              <>
                {!availableBatch(batch, steps) ? (
                  <Notice tone="warning">Revisa el estado del lote antes de continuar.</Notice>
                ) : options.length ? (
                  <>
                    <fieldset className="grid min-w-0 gap-3" disabled={pending || !!issue}>
                      <Field label="Avanzar a">
                        <Select
                          value={next}
                          onChange={(e) => {
                            setNext(e.target.value);
                            review(null);
                          }}
                        >
                          <option value="">Selecciona la siguiente etapa</option>
                          {options.map((s) => (
                            <option key={s.code} value={s.code}>
                              {s.label}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      {target && (
                        <>
                          <div role="status">
                            {unknown ? (
                              <Notice tone="danger">
                                Faltan datos para comprobar todas las entregas. Revisa cada pedido antes de continuar.
                              </Notice>
                            ) : (
                              <>
                                <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-sunken p-3 text-center text-xs">
                                  {[
                                    [advances, 'Avanzan'],
                                    [waits, 'Falta pago'],
                                    [rows.length - advances - waits, 'Sin cambio'],
                                  ].map(([count, name]) => (
                                    <div key={name}>
                                      <strong className="block text-base tabular">{count}</strong>
                                      {name}
                                    </div>
                                  ))}
                                </div>
                                {!advances ? (
                                  <p className="mt-2 text-sm text-ink-2">Ninguna entrega puede avanzar a esta etapa.</p>
                                ) : waits > 0 ? (
                                  <p className="mt-2 text-sm text-ink-2">
                                    Las entregas pendientes de{' '}
                                    {target.requires_payment === 'full' ? 'pago completo' : 'anticipo'} conservan su
                                    estado.
                                  </p>
                                ) : null}
                              </>
                            )}
                          </div>
                          {!!advances && !unknown && (
                            <>
                              <details className="min-w-0 text-sm">
                                <summary className="min-h-11 cursor-pointer py-3 font-semibold text-brand">
                                  {note.trim() ? 'Revisar nota para clientes' : 'Añadir nota para clientes'}
                                </summary>
                                <Field
                                  label="Nota para los clientes (opcional)"
                                  hint="Visible en el seguimiento de las entregas que avancen."
                                >
                                  <Textarea
                                    rows={2}
                                    value={note}
                                    onChange={(e) => {
                                      setNote(e.target.value);
                                      review(null);
                                    }}
                                  />
                                </Field>
                              </details>
                              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-5">
                                <input
                                  type="checkbox"
                                  checked={reviewed}
                                  onChange={(e) => review(e.target.checked ? { items: items.data, steps } : null)}
                                  className="mt-0.5 size-5 shrink-0 accent-brand"
                                />
                                <span>
                                  Confirmo <strong>«{target.label}»</strong> para{' '}
                                  {advances === 1 ? '1 entrega' : advances + ' entregas'}.{' '}
                                  {target.notify_buyer
                                    ? advances === 1
                                      ? 'Se avisará al cliente.'
                                      : 'Se avisará a los clientes.'
                                    : null}
                                </span>
                              </label>
                            </>
                          )}
                        </>
                      )}
                    </fieldset>
                  </>
                ) : (
                  <Notice>La entrega final se marca en cada pedido.</Notice>
                )}
                <Table head={['Pedido', 'Tienda', 'Estado', 'Pago', ...(target ? ['Resultado'] : [])]}>
                  {display.map(({ f, status }) => (
                    <tr key={f.id}>
                      <Td>
                        {f.orders ? (
                          <Link
                            prefetch={false}
                            className="font-semibold text-brand"
                            href={'/admin/pedidos/ver?id=' + f.order_id}
                          >
                            {f.orders.number}
                          </Link>
                        ) : (
                          'Sin pedido'
                        )}
                        <div className="text-xs text-ink-2">Entrega {f.seq}</div>
                      </Td>
                      <Td>{stores.name(f.store_id)}</Td>
                      <Td>{label(f.flow, f.status)}</Td>
                      <Td>
                        <Badge tone={orderPayTone[f.orders?.payment_status ?? '']}>
                          {PAYMENT_STATUS_LABEL[f.orders?.payment_status ?? ''] ?? 'Sin confirmar'}
                        </Badge>
                      </Td>
                      {target && (
                        <Td>
                          <Badge tone={status === 'advance' ? 'success' : status === 'same' ? 'neutral' : 'warning'}>
                            {status === 'advance'
                              ? 'Avanza'
                              : status === 'wait'
                                ? 'Falta pago'
                                : status === 'same'
                                  ? 'Sin cambio'
                                  : 'Revisar'}
                          </Badge>
                        </Td>
                      )}
                    </tr>
                  ))}
                </Table>
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
