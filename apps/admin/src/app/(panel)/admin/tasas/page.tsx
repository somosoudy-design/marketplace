'use client';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState, useEffect } from 'react';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Loading,
  Notice,
  PageHeader,
  Table,
  Tabs,
  Td,
  Toggle,
} from '@/components/ui';
import { useLeaveForm } from '@/components/DraftBoundary';
import { dateTime } from '@/lib/format';
import { db, rpc, run } from '@/lib/kora';
import {
  PAIRS,
  type Pair,
  type Status,
  type Policy,
  type Source,
  formatRate,
  sourceName,
  type ReadResult,
} from './shared';
import { ManualDialog, SourceDialog, SyncDialog } from './Actions';
import { PolicyCard } from './PolicyCard';
import { GapCard } from './GapCard';
import './rates.css';

function useNow() {
  const [now, set] = useState(() => Date.now());
  useEffect(() => {
    const ticker = setInterval(() => set(Date.now()), 15000);
    return () => clearInterval(ticker);
  }, []);
  return now;
}

export default function RatesPage() {
  const [pair, setPair] = useState<Pair>('USD/VES');
  const leave = useLeaveForm();
  const [manual, setManual] = useState<Policy | null>(null);
  const [sync, setSync] = useState(false);
  const [lastSync, setLastSync] = useState<ReadResult[] | null>(null);
  const [target, setTarget] = useState<Source | null>(null);
  const status = useQuery({
    queryKey: ['rate-status', pair],
    queryFn: () => rpc<Status>('rate_status', { p_pair: pair }),
    refetchInterval: 60_000,
  });
  const policy = useQuery({
    queryKey: ['rate-policy', pair],
    queryFn: () => run<Policy>(db('rate_policies').select('*').eq('pair', pair).single()),
  });
  const sources = useQuery({
    queryKey: ['rate-sources'],
    queryFn: () =>
      run<Source[]>(db('exchange_rate_sources').select('code,name,pair,kind,adapter,enabled,notes').order('code')),
  });
  const history = useQuery({
    queryKey: ['rate-history', pair],
    queryFn: () =>
      run<{ id: number; source_code: string; rate: string; observed_at: string }[]>(
        db('exchange_rates')
          .select('id,source_code,rate,observed_at')
          .eq('pair', pair)
          .order('observed_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(40),
      ),
  });
  const now = useNow();
  const p = policy.data?.pair === pair ? policy.data : null;
  const st = status.data;
  const manualUntil = p?.manual_valid_until ? Date.parse(p.manual_valid_until) : 0;
  const manualValid = manualUntil > now && !!p?.manual_rate;
  const sourceList = sources.data ?? [];
  const displaySources = sourceList.filter((s) => s.pair === pair || s.pair === '*');
  return (
    <div className="rate-screen">
      <PageHeader
        eyebrow="Finanzas"
        title="Tasas de cambio"
        description="Revisa la tasa aplicada a nuevas cotizaciones y sus fuentes."
        actions={
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => setSync(true)}>
            Consultar fuentes ahora
          </Button>
        }
      />
      {lastSync && (
        <div className="mb-4 flex flex-col gap-2" role="status">
          <p className="flex items-center justify-between gap-2 text-sm font-semibold">
            Última consulta de fuentes
            <Button variant="ghost" size="sm" onClick={() => setLastSync(null)}>
              Ocultar
            </Button>
          </p>
          {!lastSync.length && <Notice tone="warning">No se recibieron lecturas.</Notice>}
          {lastSync.map((r, i) => (
            <Notice key={r.source + i} tone={r.ok ? 'success' : 'warning'} title={sourceName(r.source)}>
              {r.ok
                ? `Lectura guardada · ${formatRate(r.rate, '')}`
                : 'Sin nueva lectura. Revisa el estado de esta fuente.'}
            </Notice>
          ))}
        </div>
      )}
      <div className="rate-tabs">
        <Tabs
          value={pair}
          onChange={(next) => {
            if (next !== pair) leave(() => setPair(next));
          }}
          items={PAIRS.map((value) => ({ value, label: value }))}
        />
      </div>
      <div className="rate-overview mb-4 grid gap-4">
        <Card title={`Tasa en uso · ${pair}`}>
          {status.isPending ? (
            <Loading rows={2} />
          ) : status.isError ? (
            <ErrorBox error={status.error} onRetry={() => status.refetch()} />
          ) : st?.available && st.rate && (!st.pair || st.pair === pair) && !(st.is_manual && p && !manualValid) ? (
            <div className="flex flex-col gap-2">
              <p className="rate-amount tabular font-display font-bold">{formatRate(st.rate, pair)}</p>
              <div className="flex flex-wrap items-center gap-2">
                {st.is_manual ? (
                  <Badge tone="warning">Tasa manual</Badge>
                ) : st.is_fallback ? (
                  <Badge tone="warning">Fuente de respaldo</Badge>
                ) : (
                  <Badge tone="success">Fuente principal</Badge>
                )}
                {st.source === 'demo' ? <Badge tone="danger">Solo demostración</Badge> : null}
                {st.base != null && Number(st.base) !== Number(st.rate) ? (
                  <Badge>Base {formatRate(st.base, pair)} + margen</Badge>
                ) : null}
              </div>
              <p className="text-sm text-ink-2">
                {st.is_manual ? 'Fijada el ' : sourceName(st.source) + ' · '}
                {dateTime(st.observed_at)}
              </p>
              {st.is_manual && manualValid && (
                <p className="text-sm font-semibold">Vence el {dateTime(p?.manual_valid_until)}</p>
              )}
            </div>
          ) : (
            <Notice tone="warning" title="Sin tasa vigente confirmada">
              Revisa el estado de las fuentes antes de cotizar en este par.{' '}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  void status.refetch();
                  void policy.refetch();
                }}
              >
                Volver a consultar
              </Button>
            </Notice>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <Button size="sm" disabled={!p || policy.isError} onClick={() => p && setManual(p)}>
              Fijar tasa manual
            </Button>
            {p?.manual_rate != null && !manualValid && (
              <span className="text-sm text-ink-2">La anterior ya no está vigente.</span>
            )}
          </div>
        </Card>
        <GapCard />
      </div>
      <div className="rate-detail grid gap-4">
        {policy.isError || sources.isError ? (
          <Card title="Política">
            <ErrorBox
              error={policy.error ?? sources.error}
              onRetry={() => {
                void policy.refetch();
                void sources.refetch();
              }}
            />
          </Card>
        ) : p && sources.data ? (
          <PolicyCard key={pair} policy={p} sources={sourceList} />
        ) : (
          <Card title="Política">
            <Loading rows={3} />
          </Card>
        )}
        <div className="grid min-w-0 content-start gap-4">
          <Card title={`Fuentes · ${pair}`} padded={false}>
            {sources.isPending ? (
              <Loading rows={2} />
            ) : sources.isError ? (
              <ErrorBox error={sources.error} onRetry={() => sources.refetch()} />
            ) : !displaySources.length ? (
              <Empty title="Sin fuentes para este par" />
            ) : (
              <ul className="divide-y divide-line">
                {displaySources.map((s) => (
                  <li key={s.code} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{s.name}</p>
                      <p className="text-[13px] text-ink-2">
                        {s.kind === 'official'
                          ? 'Oficial'
                          : s.kind === 'market_reference'
                            ? 'Referencia de mercado'
                            : s.code === 'demo'
                              ? 'Demostración'
                              : 'Manual'}{' '}
                        · {s.pair === '*' ? 'Todos los pares' : s.pair}
                      </p>
                      {s.notes && (
                        <details className="text-[13px] text-ink-2">
                          <summary className="cursor-pointer py-2 font-semibold text-brand">Detalles</summary>
                          {s.notes}
                        </details>
                      )}
                    </div>
                    <Toggle
                      label={`${s.enabled ? 'Desactivar' : 'Activar'} ${s.name}`}
                      checked={s.enabled}
                      onChange={() => setTarget(s)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={history.data?.length === 40 ? 'Últimas 40 observaciones' : 'Historial de tasas'} padded={false}>
            {history.isPending ? (
              <Loading rows={3} />
            ) : history.isError ? (
              <ErrorBox error={history.error} onRetry={() => history.refetch()} />
            ) : !history.data.length ? (
              <Empty title="Sin observaciones" />
            ) : (
              <Table head={['Fuente', 'Fecha', 'Tasa']}>
                {history.data.map((h) => (
                  <tr key={h.id}>
                    <Td>{sourceName(h.source_code)}</Td>
                    <Td>{dateTime(h.observed_at)}</Td>
                    <Td className="tabular font-semibold">{formatRate(h.rate, pair)}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
      </div>
      {manual && <ManualDialog pair={pair} policy={manual} onClose={() => setManual(null)} />}
      {target && <SourceDialog source={target} onClose={() => setTarget(null)} />}
      {sync && (
        <SyncDialog
          onClose={() => setSync(false)}
          onDone={(rows) => {
            setLastSync(rows);
            setSync(false);
          }}
        />
      )}
    </div>
  );
}
