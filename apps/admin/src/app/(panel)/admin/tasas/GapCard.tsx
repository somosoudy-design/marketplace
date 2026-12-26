'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, Card, Dialog, ErrorBox, Loading, Notice } from '@/components/ui';
import { ago, dateTime } from '@/lib/format';
import { rpc, run } from '@/lib/kora';
import { inForce, pct, useGap } from '@/lib/pricing';
import { usePanelDecision } from '@/lib/panel-decision';
import { useAuth } from '@/lib/auth';
import { PAIRS, type Status, affected, formatRate, sourceName, Footer, Problem } from './shared';

export function GapCard() {
  const gap = useGap();
  const [asking, setAsking] = useState(false);
  const last = gap.data?.[0];
  const c = gap.current;
  const diff = c ? 100 * (1 - Number(c.bcv_rate) / Number(c.usdt_ves_rate)) : null;
  return (
    <Card title="Brecha del día">
      {gap.isPending ? (
        <Loading rows={2} />
      ) : gap.isError ? (
        <ErrorBox error={gap.error} onRetry={() => gap.refetch()} />
      ) : c ? (
        <div data-testid="gap-current">
          <p className="rate-amount tabular font-display font-bold">{pct(c.gap_pct)}</p>
          <dl className="rate-snapshot mt-2">
            <div>
              <dt>BCV</dt>
              <dd>{formatRate(c.bcv_rate, 'USD/VES')}</dd>
              <dd>{sourceName(c.bcv_source)}</dd>
            </div>
            <div>
              <dt>USDT (P2P)</dt>
              <dd>{formatRate(c.usdt_ves_rate, 'USDT/VES')}</dd>
              <dd>{sourceName(c.usdt_source)}</dd>
            </div>
          </dl>
          {diff != null && Number.isFinite(diff) && (
            <p className="mt-2 text-sm font-semibold">
              Zelle y USDT · {diff === 0 ? 'Sin diferencia' : pct(Math.abs(diff)) + (diff < 0 ? ' más' : ' menos')}
            </p>
          )}
          <p className="mt-1 text-[13px] text-ink-2">
            Tomada {ago(c.taken_at)} · Hasta {dateTime(c.valid_until)}
          </p>
        </div>
      ) : (
        <Notice tone="warning" title="Sin brecha vigente">
          {last && !inForce(last) ? `La última venció el ${dateTime(last.valid_until)}. ` : ''}Revisa las tasas BCV y
          P2P. Sin brecha vigente, Zelle y USDT usan el precio principal.
        </Notice>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Button
          size="sm"
          variant="secondary"
          disabled={gap.isPending || gap.isError}
          data-testid="gap-take"
          onClick={() => setAsking(true)}
        >
          Actualizar brecha
        </Button>
        <span className="text-[13px] text-ink-2">Puede cambiar precios de productos.</span>
      </div>
      {asking && <GapConfirm onClose={() => setAsking(false)} />}
    </Card>
  );
}
function GapConfirm({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const { userId, isAdmin } = useAuth();
  const preview = useQuery({
    queryKey: ['rate-review', userId],
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    queryFn: () => Promise.all(PAIRS.map((pair) => rpc<Status>('rate_status', { p_pair: pair }))),
  });
  const rows = preview.data ?? [];
  const valid =
    rows.length === PAIRS.length &&
    rows.every(
      (r, i) => r.pair === PAIRS[i] && r.available && Number.isFinite(Number(r.rate)) && Number(r.rate) > 0 && r.source,
    );
  const enabled = isAdmin && valid && !preview.isError && !preview.isFetching;
  const decision = usePanelDecision({
    enabled,
    verify: async ({ client }) => {
      const latest = await Promise.all(PAIRS.map((pair) => run<Status>(client.rpc('rate_status', { p_pair: pair }))));
      return latest.every(
        (r, i) =>
          !!r &&
          r.available &&
          r.pair === rows[i]?.pair &&
          r.source === rows[i]?.source &&
          r.rate === rows[i]?.rate &&
          r.observed_at === rows[i]?.observed_at,
      );
    },
    submit: async ({ api }) => {
      const saved = await api.admin.takePricingSnapshot('Tomada desde el panel');
      if (!saved?.id || !Number.isFinite(Number(saved.gap_pct)) || !Number.isInteger(saved.repriced))
        throw new Error('No se recibió el registro');
      return saved;
    },
    complete: (r) => {
      toast.ok(
        `Brecha del día ${pct(r.gap_pct)}. ${r.repriced ? (r.repriced === 1 ? '1 precio actualizado' : r.repriced + ' precios actualizados') : 'Sin cambios de precios.'}`,
      );
      onClose();
    },
    invalidate: [...affected, 'pricing-snapshots', 'products', 'admin-products', 'seller-products', 'product-pricing'],
    staleMessage: 'Las tasas cambiaron. No se solicitó la actualización. Reabre la vista para revisarlas.',
  });
  return (
    <Dialog
      open
      busy={decision.pending}
      title="Actualizar brecha"
      onClose={onClose}
      footer={<Footer decision={decision} enabled={enabled} onClose={onClose} label="Actualizar y recalcular" />}
    >
      {decision.issue ? (
        <Problem text={decision.issue} />
      ) : preview.isPending ? (
        <Loading rows={3} />
      ) : preview.isError ? (
        <ErrorBox error={preview.error} onRetry={() => preview.refetch()} />
      ) : (
        <div className="rate-stack">
          <Notice tone="warning">
            Se guardará la brecha con las tasas vigentes y se recalcularán los precios de los productos que siguen su
            costo.
          </Notice>
          {rows.map((r, i) => (
            <p key={PAIRS[i]} className="text-sm">
              {PAIRS[i]} ·{' '}
              <strong>{r?.available && r.pair === PAIRS[i] ? formatRate(r.rate, r.pair) : 'Sin tasa'}</strong>{' '}
              {sourceName(r?.source)}
            </p>
          ))}
          {!valid && <p role="alert">Revisa las tasas que faltan antes de actualizar la brecha.</p>}
        </div>
      )}
    </Dialog>
  );
}
