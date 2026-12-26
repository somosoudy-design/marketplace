'use client';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, Card, Dialog, Field, Input, Notice, Select } from '@/components/ui';
import { useUnsavedDraft } from '@/components/DraftBoundary';
import { dateTime } from '@/lib/format';
import { run } from '@/lib/kora';
import { ratePolicyPayload, type RatePolicyDraft } from '@/lib/rate-policy';
import { usePanelDecision } from '@/lib/panel-decision';
import { useAuth } from '@/lib/auth';
import {
  type Policy,
  type Source,
  affected,
  formatRate,
  sourceName,
  samePolicy,
  verifyPolicy,
  Footer,
  Problem,
} from './shared';

const asDraft = (p: Policy): RatePolicyDraft => ({
  primary: p.primary_source,
  fallbacks: p.fallback_sources.join(','),
  margin: String(p.margin_pct),
  maxAge: String(p.max_age_minutes),
  rounding: String(p.rounding_decimals),
});
export function PolicyCard({ policy: p, sources }: { policy: Policy; sources: Source[] }) {
  const [draft, setDraft] = useState<{ original: Policy; form: RatePolicyDraft } | null>(null);
  const [confirm, setConfirm] = useState<{ p: Policy; f: RatePolicyDraft; sources: Source[] } | null>(null);
  const baseline = draft?.original ?? p;
  const f = draft?.form ?? asDraft(p);
  const dirty = JSON.stringify(f) !== JSON.stringify(asDraft(baseline));
  const stale = dirty && !samePolicy(baseline, p);
  useUnsavedDraft(dirty);
  function change(patch: Partial<RatePolicyDraft>) {
    const next = { ...f, ...patch };
    setDraft(JSON.stringify(next) === JSON.stringify(asDraft(baseline)) ? null : { original: baseline, form: next });
  }
  const options = sources.filter((s) => s.pair === p.pair || s.pair === '*');
  const name = (code: string) => options.find((s) => s.code === code)?.name ?? sourceName(code);
  const fallback = f.fallbacks.split(',').filter(Boolean);
  const extra = options.filter((s) => s.code !== f.primary && !fallback.includes(s.code));
  const primary = options.find((s) => s.code === f.primary);
  function reorder(index: number, offset: number) {
    const copy = [...fallback];
    copy.splice(index + offset, 0, ...copy.splice(index, 1));
    change({ fallbacks: copy.join(',') });
  }
  let problem = '';
  let unchanged = false;
  try {
    const payload = ratePolicyPayload(p.pair, f, sources);
    unchanged =
      payload.primary_source === p.primary_source &&
      payload.margin_pct === Number(p.margin_pct) &&
      payload.max_age_minutes === p.max_age_minutes &&
      payload.rounding_decimals === p.rounding_decimals &&
      JSON.stringify(payload.fallback_sources) === JSON.stringify(p.fallback_sources);
  } catch (error) {
    problem = error instanceof Error ? error.message : 'Revisa la política.';
  }
  return (
    <Card title={`Política · ${p.pair}`}>
      <div className="rate-stack">
        {stale && (
          <Notice tone="warning">
            La configuración cambió desde que empezaste. Revisa los valores antes de continuar.{' '}
            <Button size="sm" variant="secondary" onClick={() => setDraft(null)}>
              Cargar versión actual
            </Button>
          </Notice>
        )}
        <Field label="Fuente principal" hint={primary && primary.name.length > 23 ? primary.name : undefined}>
          <Select
            value={f.primary}
            onChange={(e) => {
              const next = e.target.value;
              change({ primary: next, fallbacks: fallback.filter((code) => code !== next).join(',') });
            }}
          >
            {!primary && <option value={f.primary}>Fuente no disponible</option>}
            {options.map((s) => (
              <option value={s.code} key={s.code}>
                {s.name}
                {s.enabled ? '' : ' · Inactiva'}
              </option>
            ))}
          </Select>
        </Field>
        <section className="rate-stack gap-2" aria-label="Orden de respaldo">
          <h3 className="text-sm font-semibold">Fuentes de respaldo</h3>
          <p className="text-[13px] text-ink-2">Si falta la principal, se consultan en este orden.</p>
          {fallback.length > 0 && (
            <ol className="rate-fallbacks">
              {fallback.map((code, i) => (
                <li key={code}>
                  <span>
                    {i + 1}. {name(code)}
                    {!options.find((s) => s.code === code)?.enabled ? ' · Inactiva' : ''}
                  </span>
                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={!i}
                      aria-label={`Subir ${name(code)}`}
                      onClick={() => reorder(i, -1)}
                    >
                      <ChevronUp size={18} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={i === fallback.length - 1}
                      aria-label={`Bajar ${name(code)}`}
                      onClick={() => reorder(i, 1)}
                    >
                      <ChevronDown size={18} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Quitar ${name(code)}`}
                      onClick={() => change({ fallbacks: fallback.filter((c) => c !== code).join(',') })}
                    >
                      <X size={17} />
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {extra.length ? (
            <Select
              value=""
              aria-label="Añadir respaldo"
              onChange={(e) => {
                if (e.target.value) change({ fallbacks: [...fallback, e.target.value].join(',') });
              }}
            >
              <option value="">Añadir respaldo</option>
              {extra.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                  {s.enabled ? '' : ' · Inactiva'}
                </option>
              ))}
            </Select>
          ) : !fallback.length ? (
            <p className="text-sm text-ink-2">No hay otras fuentes para este par.</p>
          ) : null}
        </section>
        <div className="rate-form-pair">
          <Field label="Margen (%)" hint="Sobre la tasa base">
            <Input inputMode="decimal" value={f.margin} onChange={(e) => change({ margin: e.target.value })} />
          </Field>
          <Field label="Decimales" hint="De 0 a 8">
            <Input inputMode="numeric" value={f.rounding} onChange={(e) => change({ rounding: e.target.value })} />
          </Field>
        </div>
        <Field
          label="Antigüedad máxima (min)"
          hint={
            p.pair === 'USD/VES'
              ? 'BCV utiliza la fecha valor y el calendario bancario. Para las demás fuentes se aplica el límite en minutos.'
              : 'Una lectura con más antigüedad no se utiliza.'
          }
        >
          <Input inputMode="numeric" value={f.maxAge} onChange={(e) => change({ maxAge: e.target.value })} />
        </Field>
        {p.manual_rate != null && (
          <p className="text-sm text-ink-2">
            Última tasa manual · {formatRate(p.manual_rate, p.pair)}
            {p.manual_valid_until ? ' · Hasta ' + dateTime(p.manual_valid_until) : ''}
            {p.manual_note ? ' · ' + p.manual_note : ''}
          </p>
        )}
        {!!problem && (
          <p className="text-sm font-medium text-danger" role="status">
            {problem}
          </p>
        )}
        <div className="rate-footer">
          {dirty && (
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Descartar
            </Button>
          )}
          <Button
            disabled={!dirty || !!problem || unchanged || stale}
            onClick={() => setConfirm({ p: baseline, f, sources })}
          >
            Guardar
          </Button>
        </div>
      </div>
      {confirm && (
        <PolicyConfirm
          {...confirm}
          onClose={() => setConfirm(null)}
          onSaved={() => {
            setDraft(null);
            setConfirm(null);
          }}
        />
      )}
    </Card>
  );
}

function PolicyConfirm({
  p,
  f,
  sources,
  onClose,
  onSaved,
}: {
  p: Policy;
  f: RatePolicyDraft;
  sources: Source[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const { isAdmin } = useAuth();
  const payload = ratePolicyPayload(p.pair, f, sources);
  const selected = [payload.primary_source, ...payload.fallback_sources];
  const decision = usePanelDecision({
    enabled: isAdmin,
    verify: async (bound) => {
      if (!(await verifyPolicy(bound, p))) return false;
      const current = await run<Source[]>(
        bound.client.from('exchange_rate_sources').select('code,enabled,pair,name').in('code', selected),
      );
      return selected.every((code) => {
        const before = sources.find((s) => s.code === code);
        const now = current.find((s) => s.code === code);
        return (
          !!before && !!now && before.enabled === now.enabled && before.pair === now.pair && before.name === now.name
        );
      });
    },
    submit: async ({ client }) => {
      const row = await run<Policy | null>(
        client
          .from('rate_policies')
          .update(payload)
          .eq('pair', p.pair)
          .eq('updated_at', p.updated_at)
          .select('*')
          .maybeSingle(),
      );
      if (
        !row ||
        row.pair !== p.pair ||
        row.primary_source !== payload.primary_source ||
        Number(row.margin_pct) !== payload.margin_pct ||
        row.rounding_decimals !== payload.rounding_decimals ||
        row.max_age_minutes !== payload.max_age_minutes ||
        JSON.stringify(row.fallback_sources) !== JSON.stringify(payload.fallback_sources)
      )
        throw new Error('Actualización sin confirmar');
      return row;
    },
    invalidate: affected,
    complete: (row) => {
      qc.setQueryData(['rate-policy', p.pair], row);
      toast.ok('Política actualizada');
      onSaved();
    },
  });
  return (
    <Dialog
      open
      onClose={onClose}
      busy={decision.pending}
      title={`Revisar política · ${p.pair}`}
      footer={<Footer decision={decision} onClose={onClose} enabled={isAdmin} label="Confirmar cambios" />}
    >
      {decision.issue ? (
        <Problem text={decision.issue} />
      ) : (
        <div className="rate-stack">
          <Notice tone="warning">Esta política puede cambiar el valor de las nuevas cotizaciones.</Notice>
          <ol className="list-decimal pl-5">
            {selected.map((code, i) => {
              const source = sources.find((s) => s.code === code);
              return (
                <li key={code}>
                  {i ? 'Respaldo' : 'Principal'} · {source?.name}
                  {source?.enabled ? '' : ' (inactiva)'}
                </li>
              );
            })}
          </ol>
          <p>
            Margen de {String(payload.margin_pct).replace('.', ',')} % · {payload.rounding_decimals} decimales
          </p>
          <p>Antigüedad máxima de {payload.max_age_minutes} minutos</p>
        </div>
      )}
    </Dialog>
  );
}
