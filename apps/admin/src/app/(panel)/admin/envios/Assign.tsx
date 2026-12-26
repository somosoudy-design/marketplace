'use client';
import { useState } from 'react';
import { useSteps } from '@/components/Fulfillment';
import { Pagination } from '@/components/Pagination';
import { Badge, Button, Dialog, Empty, ErrorBox, Input, Loading, Notice } from '@/components/ui';
import { useToast } from '@/components/toast';
import { useStoresIndex } from '@/lib/hooks';
import { run } from '@/lib/kora';
import { usePanelDecision } from '@/lib/panel-decision';
import { assignable, availableBatch, type Batch, type Shipment } from '@/lib/batch-review';
import { useBatches, refreshShipments, verify } from './data';

export function Assign({
  rows,
  reset,
  close,
  newBatch,
}: {
  rows: Shipment[];
  reset: () => void;
  close: () => void;
  newBatch: () => void;
}) {
  const { q, term, typing, value, search, rows: choices, page, more, change } = useBatches(true);
  const [target, choose] = useState<Batch | null>(null);
  const { steps, query, label } = useSteps();
  const stores = useStoresIndex();
  const toast = useToast();
  const enabled =
    !!target &&
    !query.isError &&
    availableBatch(target, steps) &&
    rows.length > 0 &&
    rows.every((f) => assignable(f, steps));
  const decision = usePanelDecision({
    enabled,
    invalidate: refreshShipments,
    verify: (bound) => verify(bound, target!, steps, rows, 'assign'),
    submit: ({ client }) =>
      run<number>(client.rpc('assign_to_batch', { p_batch_id: target!.id, p_fulfillment_ids: rows.map((f) => f.id) })),
    complete: (n) => {
      if (n === rows.length)
        toast.ok(n === 1 ? 'Entrega asignada a ' + target!.code : n + ' entregas asignadas a ' + target!.code);
      else toast.error(new Error('Se asignaron ' + n + ' de ' + rows.length + '. Revisa el lote antes de continuar.'));
      reset();
    },
  });
  const { pending, issue } = decision;
  return (
    <Dialog
      open
      busy={pending}
      onClose={issue ? reset : close}
      title={target ? 'Revisar asignación' : 'Elegir lote'}
      footer={
        issue ? (
          <Button onClick={reset}>Volver a la lista</Button>
        ) : target ? (
          <Button loading={pending} disabled={!enabled} onClick={decision.confirm}>
            {rows.length === 1 ? 'Asignar entrega' : 'Asignar ' + rows.length + ' entregas'}
          </Button>
        ) : undefined
      }
    >
      <div className="grid min-w-0 gap-4">
        {issue && <Notice tone="danger">{issue}</Notice>}
        {target ? (
          <>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl bg-sunken p-3">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-bold">{target.code}</p>
                <p className="text-sm">{label('import_order', target.step_code)}</p>
                {target.carrier && <p className="text-sm text-ink-2">{target.carrier}</p>}
              </div>
              {!issue && (
                <Button disabled={pending} size="sm" variant="secondary" onClick={() => choose(null)}>
                  Cambiar lote
                </Button>
              )}
            </div>
            <Notice>Estas entregas conservan su estado. Podrás actualizarlas desde el lote.</Notice>
            <ul className="divide-y divide-line text-sm">
              {rows.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <p className="font-bold">
                      {f.orders?.number} · Entrega {f.seq}
                    </p>
                    <p className="text-ink-2">{stores.name(f.store_id)}</p>
                  </div>
                  <Badge>{label(f.flow, f.status)}</Badge>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <Input
              type="search"
              className="w-full"
              aria-label="Buscar lote"
              value={value}
              onChange={(e) => search(e.target.value)}
              placeholder="Código de lote"
            />
            {typing || q.isPending || query.isPending ? (
              <Loading />
            ) : q.isError || query.isError ? (
              <ErrorBox
                error={q.error ?? query.error}
                onRetry={() => {
                  void q.refetch();
                  void query.refetch();
                }}
              />
            ) : !choices.length ? (
              <Empty
                title={term ? 'No encontramos un lote abierto' : page ? 'No hay más lotes' : 'No hay lotes abiertos'}
                action={<Button onClick={newBatch}>Nuevo lote</Button>}
              />
            ) : (
              <ul className="space-y-2">
                {choices.map((b) => {
                  const ok = availableBatch(b, steps);
                  return (
                    <li key={b.id}>
                      <button
                        disabled={!ok}
                        type="button"
                        onClick={() => choose(b)}
                        className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-line p-3 text-left text-sm [overflow-wrap:anywhere] hover:border-brand disabled:opacity-60"
                      >
                        <span className="min-w-0">
                          <strong className="block">{b.code}</strong>
                          <span className="text-ink-2">{[b.carrier, b.description].filter(Boolean).join(' · ')}</span>
                        </span>
                        <Badge tone={ok ? 'brand' : 'warning'}>
                          {ok ? label('import_order', b.step_code) : 'Revisar estado'}
                        </Badge>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <Pagination label="lotes" page={page} more={more} change={change} busy={q.isFetching || typing} />
          </>
        )}
      </div>
    </Dialog>
  );
}
