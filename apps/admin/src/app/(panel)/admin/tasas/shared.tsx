'use client';
import { Button, Notice } from '@/components/ui';
import { RATE_SOURCE_LABEL } from '@/lib/format';
import { run } from '@/lib/kora';
import { usePanelDecision, type BoundPanel } from '@/lib/panel-decision';

export const PAIRS = ['USD/VES', 'USDT/VES', 'USD/USDT'] as const;
export type Pair = (typeof PAIRS)[number];
export type Status = {
  available: boolean;
  pair: string;
  rate?: number;
  base?: number;
  source?: string;
  observed_at?: string;
  is_manual?: boolean;
  is_fallback?: boolean;
  reason?: string;
  stale_since?: string;
};
export type Policy = {
  pair: string;
  primary_source: string;
  fallback_sources: string[];
  margin_pct: string;
  max_age_minutes: number;
  rounding_decimals: number;
  manual_rate: string | null;
  manual_valid_until: string | null;
  manual_note: string | null;
  enabled: boolean;
  updated_at: string;
};
export type Source = {
  code: string;
  name: string;
  pair: string;
  kind: string;
  adapter: string;
  enabled: boolean;
  docs_url: string | null;
  notes: string | null;
};

export const affected = ['rate-policy', 'rate-status', 'rate-sources', 'rate-history', 'admin-dashboard', 'audit'];
export const formatRate = (n: string | number | undefined, pair: string) =>
  n == null || !Number.isFinite(Number(n))
    ? '—'
    : (pair.endsWith('/VES') ? 'Bs. ' : '') +
      Number(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 8 });
export const sourceName = (code?: string) => (code ? (RATE_SOURCE_LABEL[code] ?? code) : 'Sin identificar');
export function samePolicy(p: Policy, current: Policy | null) {
  return !!current && !!p.updated_at && current.pair === p.pair && current.updated_at === p.updated_at;
}
export async function verifyPolicy({ client }: BoundPanel, before: Policy) {
  const latest = await run<Policy | null>(
    client.from('rate_policies').select('*').eq('pair', before.pair).maybeSingle(),
  );
  return samePolicy(before, latest);
}
export type ReadResult = { source: string; ok: boolean; rate?: number; error?: string };

type Decision = ReturnType<typeof usePanelDecision>;
type FooterProps = { decision: Decision; onClose: () => void; enabled: boolean; label: string; danger?: boolean };
export function Footer({ decision: d, onClose, enabled, label, danger }: FooterProps) {
  return d.issue ? (
    <Button onClick={onClose}>Volver</Button>
  ) : (
    <div className="rate-footer">
      <Button variant="ghost" disabled={d.pending} onClick={onClose}>
        Cancelar
      </Button>
      <Button variant={danger ? 'danger' : 'primary'} disabled={!enabled} loading={d.pending} onClick={d.confirm}>
        {label}
      </Button>
    </div>
  );
}
export function Problem({ text }: { text: string }) {
  return (
    <div role="alert">
      <Notice tone="warning">{text}</Notice>
    </div>
  );
}
