'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { koraForActor } from '@/lib/kora';
import { dateTime } from '@/lib/format';
import { totalBalances, type Balance } from '@/lib/settlement';
import { BalanceStats, balanceOptions, balanceWorkers, sellerBalance } from './Payouts';
import { Button, Notice } from './ui';

type Props = { ids: string[]; actor: string; close: () => void };
// This view exists only after an explicit request. Leaving the page, changing
// the seller directory or opening a decision discards the snapshot.
export function AllStoreBalances({ ids, actor, close }: Props) {
  const job = useId();
  const [count, progress] = useState(0);
  const client = useQueryClient();
  const report = useQuery({
    queryKey: ['balance', 'directory-total', actor, job, ids],
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const start = Date.now();
      const bound = await koraForActor(actor);
      const rows: Balance[] = [];
      for (let i = 0; i < ids.length; i += balanceWorkers) {
        signal.throwIfAborted();
        await bound.assertCurrent();
        const group = await Promise.allSettled(
          ids.slice(i, i + balanceWorkers).map((id) => sellerBalance(bound, id, signal)),
        );
        signal.throwIfAborted();
        for (const result of group) {
          if (result.status === 'rejected') throw new Error('Faltan saldos por consultar.');
          rows.push(result.value);
        }
        progress(rows.length);
      }
      await bound.assertCurrent();
      signal.throwIfAborted();
      const total = totalBalances(rows);
      if (!total || rows.length !== ids.length) throw new Error('No se pudo comprobar el saldo total.');
      // Update existing rows only. Never overwrite newer individual reads or
      // cache an entire large directory as separate records.
      ids.forEach((id, i) => {
        const key = balanceOptions(id, actor).queryKey;
        const previous = client.getQueryState(key);
        if (previous && previous.dataUpdatedAt <= start && previous.fetchStatus === 'idle') {
          client.setQueryData(key, rows[i]);
        }
      });
      return total;
    },
  });
  if (report.isError)
    return (
      <div className="mb-4">
        <Notice title="Saldo total sin confirmar" tone="warning">
          Faltan datos de una o más tiendas. Puedes consultar cada tienda por separado.
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                progress(0);
                void report.refetch();
              }}
            >
              Reintentar total
            </Button>
            <Button size="sm" variant="ghost" onClick={close}>
              Cerrar
            </Button>
          </div>
        </Notice>
      </div>
    );
  if (report.isPending || report.isFetching)
    return (
      <div className="balance-request">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold" role="status">
            {report.isPaused ? 'Esperando conexión' : 'Consultando saldos'} · {count} de {ids.length}
          </p>
          <progress
            aria-label="Tiendas consultadas"
            value={count}
            max={ids.length}
            className="block mt-2 w-full accent-brand"
          />
        </div>
        <Button size="sm" variant="secondary" onClick={close}>
          Cancelar consulta
        </Button>
      </div>
    );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
        <p role="status" className="text-sm text-ink-2">
          Total de {ids.length} tiendas · Consulta completada {dateTime(new Date(report.dataUpdatedAt).toISOString())}
        </p>
        <div className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              progress(0);
              void report.refetch();
            }}
          >
            Actualizar total
          </Button>
          <Button size="sm" variant="ghost" onClick={close}>
            Ocultar total
          </Button>
        </div>
      </div>
      <BalanceStats b={report.data} all />
    </>
  );
}
