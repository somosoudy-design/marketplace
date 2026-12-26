'use client';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, Dialog, Field, Input, Notice, Textarea } from '@/components/ui';
import { apiPost, run } from '@/lib/kora';
import { manualRateInput } from '@/lib/rate-policy';
import { usePanelDecision } from '@/lib/panel-decision';
import { useAuth } from '@/lib/auth';
import {
  type Pair,
  type Policy,
  type Source,
  affected,
  formatRate,
  verifyPolicy,
  Footer,
  Problem,
  type ReadResult,
} from './shared';

export function ManualDialog({ pair, policy, onClose }: { pair: Pair; policy: Policy; onClose: () => void }) {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [clear, setClear] = useState(false);
  const [rate, setRate] = useState('');
  const [minutes, setMinutes] = useState('240');
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState(false);
  const input = manualRateInput(rate, minutes, note);
  const data = input.value;
  const enabled = isAdmin && policy.pair === pair && checked && (clear ? policy.manual_rate != null : !!data);
  const decision = usePanelDecision({
    enabled,
    verify: (bound) => verifyPolicy(bound, policy),
    submit: async ({ api }) => {
      if (clear && policy.manual_rate != null) return api.admin.clearManualRate(pair);
      if (!data || clear) throw new Error('Tasa incompleta');
      return api.admin.setManualRate(pair, data.rate, data.minutes, data.note);
    },
    invalidate: affected,
    complete: () => {
      toast.ok(clear ? 'Tasa manual retirada' : `Tasa manual ${pair} fijada`);
      onClose();
    },
    staleMessage: 'La política cambió. No se envió la operación. Revisa el valor actualizado.',
  });
  const changeMode = (v: boolean) => {
    setClear(v);
    setChecked(false);
  };
  return (
    <Dialog
      open
      busy={decision.pending}
      onClose={onClose}
      title={`${clear ? 'Retirar tasa' : 'Tasa manual'} · ${pair}`}
      footer={
        <Footer
          decision={decision}
          enabled={enabled}
          onClose={onClose}
          label={clear ? 'Retirar tasa' : 'Fijar tasa'}
          danger={clear}
        />
      }
    >
      {decision.issue ? (
        <Problem text={decision.issue} />
      ) : (
        <fieldset disabled={decision.pending} className="rate-stack">
          {clear ? (
            <>
              <Notice tone="warning">
                Se retirará el valor manual de {formatRate(policy.manual_rate ?? undefined, pair)}. Si ninguna fuente
                automática está vigente, las nuevas cotizaciones pueden quedar bloqueadas.
              </Notice>
              <Button variant="secondary" onClick={() => changeMode(false)}>
                Volver a editar
              </Button>
            </>
          ) : (
            <>
              <Notice tone="info">
                La tasa manual tiene prioridad mientras esté vigente. El motivo queda en auditoría.
              </Notice>
              <Field
                label="Tasa"
                error={rate ? input.rateError : null}
                hint={
                  Number(policy.margin_pct)
                    ? `Se aplicará el margen configurado de ${policy.margin_pct} %.`
                    : 'Hasta 8 decimales. Sin separadores de miles.'
                }
              >
                <Input
                  inputMode="decimal"
                  autoComplete="off"
                  value={rate}
                  onChange={(e) => {
                    setRate(e.target.value);
                    setChecked(false);
                  }}
                />
              </Field>
              <Field label="Vigencia (minutos)" error={input.timeError} hint="Al menos 5 minutos.">
                <Input
                  inputMode="numeric"
                  value={minutes}
                  onChange={(e) => {
                    setMinutes(e.target.value);
                    setChecked(false);
                  }}
                />
              </Field>
              <Field label="Motivo" error={note ? input.noteError : null}>
                <Textarea
                  rows={2}
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setChecked(false);
                  }}
                />
              </Field>
            </>
          )}
          {(clear || data) && (
            <label className="rate-check">
              <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              <span>
                {clear
                  ? `Quiero retirar la tasa manual de ${pair}.`
                  : `Fijar ${pair} en ${formatRate(data?.rate, pair)} por ${data?.minutes} minutos.`}
              </span>
            </label>
          )}
          {policy.manual_rate != null && !clear && (
            <Button variant="ghost" className="text-danger" onClick={() => changeMode(true)}>
              Retirar tasa manual
            </Button>
          )}
        </fieldset>
      )}
    </Dialog>
  );
}
export function SourceDialog({ source: s, onClose }: { source: Source; onClose: () => void }) {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const enabled = isAdmin;
  const decision = usePanelDecision({
    enabled,
    verify: async ({ client }) => {
      const fresh = await run<Source | null>(
        client.from('exchange_rate_sources').select('code,name,pair,enabled,adapter').eq('code', s.code).maybeSingle(),
      );
      return (
        !!fresh &&
        fresh.name === s.name &&
        fresh.pair === s.pair &&
        fresh.enabled === s.enabled &&
        fresh.adapter === s.adapter
      );
    },
    submit: async ({ client }) => {
      const updated = await run<{ code: string; enabled: boolean } | null>(
        client
          .from('exchange_rate_sources')
          .update({ enabled: !s.enabled })
          .eq('code', s.code)
          .eq('enabled', s.enabled)
          .select('code,enabled')
          .maybeSingle(),
      );
      if (!updated || updated.code !== s.code || updated.enabled === s.enabled) throw new Error('Cambio no comprobado');
    },
    invalidate: affected,
    complete: () => {
      toast.ok(s.enabled ? 'Fuente desactivada' : 'Fuente activada');
      onClose();
    },
  });
  return (
    <Dialog
      open
      busy={decision.pending}
      title={s.enabled ? 'Desactivar fuente' : 'Activar fuente'}
      onClose={onClose}
      footer={
        <Footer
          decision={decision}
          enabled={enabled}
          label={s.enabled ? 'Desactivar' : 'Activar'}
          onClose={onClose}
          danger={s.enabled}
        />
      }
    >
      {decision.issue ? (
        <Problem text={decision.issue} />
      ) : (
        <div className="rate-stack">
          <p className="font-semibold">
            {s.name} · {s.pair === '*' ? 'Todos los pares' : s.pair}
          </p>
          <Notice tone="warning">
            {s.enabled
              ? 'Si no hay otra fuente vigente, se pueden bloquear las cotizaciones que dependen de esta fuente.'
              : s.code === 'demo'
                ? 'Es una fuente de demostración. No debe usarse con clientes.'
                : 'Las políticas que incluyen esta fuente podrán utilizar sus lecturas vigentes.'}
          </Notice>
        </div>
      )}
    </Dialog>
  );
}
export function SyncDialog({ onClose, onDone }: { onClose: () => void; onDone: (rows: ReadResult[]) => void }) {
  const { userId, isAdmin } = useAuth();
  const enabled = !!userId && isAdmin;
  const decision = usePanelDecision({
    enabled,
    verify: async (bound) => {
      await bound.assertCurrent();
      return true;
    },
    submit: async () => {
      const payload = await apiPost<{ results: ReadResult[] }>('/api/rates/sync', undefined, userId ?? undefined);
      if (!Array.isArray(payload?.results)) throw new Error('Sin resultados');
      return payload.results;
    },
    invalidate: affected,
    complete: onDone,
  });
  return (
    <Dialog
      open
      busy={decision.pending}
      title="Consultar fuentes"
      onClose={onClose}
      footer={<Footer decision={decision} enabled={enabled} onClose={onClose} label="Consultar y guardar" />}
    >
      {decision.issue ? (
        <Problem text={decision.issue} />
      ) : (
        <p>
          Se consultarán las fuentes automáticas activas de todos los pares. Las lecturas válidas se guardarán y podrán
          utilizarse en las próximas cotizaciones.
        </p>
      )}
    </Dialog>
  );
}
