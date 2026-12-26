'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  Notice,
  PageHeader,
  Stat,
  Table,
  Tabs,
  Td,
} from '@/components/ui';
import { RecordReview } from '@/components/ConfigReview';
import { useLeaveForm, useUnsavedDraft } from '@/components/DraftBoundary';
import { useAuth } from '@/lib/auth';
import { DEFAULTS, PARAMS, displayRanking, inspectRanking, type Ranking, type RankingRow } from '@/lib/ranking';
import './recommendations.css';
import { date } from '@/lib/format';
import { db, kora, run } from '@/lib/kora';

const PERIODS = [
  { value: '7', label: '7 días' },
  { value: '14', label: '14 días' },
  { value: '30', label: '30 días' },
] as const;
type Period = (typeof PERIODS)[number]['value'];

const SLOT_NAMES: Record<string, string> = {
  home_for_you: 'Inicio · Para ti',
  home_featured: 'Inicio · Destacados',
  home_popular: 'Inicio · Lo más elegido',
  home_recent: 'Inicio · Vistos recientemente',
  cart_empty: 'Carrito vacío · Sugerencias',
  related: 'Ficha de producto · Relacionados',
};

/** Below this many impressions a CTR difference between two spaces is mostly noise. */
const SMALL_SAMPLE = 1000;

const int = (n: number) => n.toLocaleString('es-VE');
const pct = (n: number | null) => (n == null ? '—' : `${n.toLocaleString('es-VE', { maximumFractionDigits: 1 })} %`);
const ratio = (a: number, b: number) => (b > 0 ? Math.round((1000 * a) / b) / 10 : null);

export default function RecommendationsPage() {
  const { userId } = useAuth();
  const [period, setPeriod] = useState<Period>('14');
  const q = useQuery({
    queryKey: ['rec-metrics', userId, period],
    queryFn: () => kora().api.admin.recommendationMetrics(Number(period)),
  });
  const collections = useQuery({
    queryKey: ['collection-names', userId],
    queryFn: () => run<{ slug: string; title: string }[]>(db('collections').select('slug, title')),
    staleTime: 5 * 60_000,
  });
  const slotName = (slot: string) => {
    if (SLOT_NAMES[slot]) return SLOT_NAMES[slot];
    if (slot.startsWith('collection:')) {
      const slug = slot.slice('collection:'.length);
      return `Colección · ${collections.data?.find((c) => c.slug === slug)?.title ?? slug}`;
    }
    return slot;
  };

  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Recomendaciones"
        description="Consulta qué productos despiertan interés y ajusta el orden de «Para ti»."
      />
      <Tabs value={period} onChange={setPeriod} items={PERIODS.map((p) => ({ value: p.value, label: p.label }))} />

      {q.isPending ? (
        <Loading rows={5} />
      ) : q.isError ? (
        <ErrorBox error={q.error} onRetry={() => q.refetch()} />
      ) : (
        (() => {
          const m = q.data;
          const totals = m.slots.reduce(
            (t, s) => ({ impressions: t.impressions + s.impressions, clicks: t.clicks + s.clicks }),
            { impressions: 0, clicks: 0 },
          );
          const demoShare = m.events ? m.demo_events / m.events : 0;
          const maxCtr = Math.max(...m.slots.map((s) => s.ctr_pct ?? 0), 1);
          return (
            <div className="mb-8 flex flex-col gap-5" data-testid="rec-metrics">
              {!m.events ? null : demoShare > 0 ? (
                <Notice
                  tone="warning"
                  title={
                    (demoShare < 0.01 ? 'Menos del 1 %' : 'El ' + Math.round(demoShare * 100) + ' %') +
                    ' de estas mediciones viene de cuentas de demostración'
                  }
                >
                  Estas pruebas también se incluyen en las cifras. Tenlo en cuenta antes de ajustar las recomendaciones.
                </Notice>
              ) : totals.impressions < SMALL_SAMPLE ? (
                <Notice tone="info" title="Muestra pequeña">
                  Hay menos de {int(SMALL_SAMPLE)} impresiones. Interpreta las diferencias entre secciones con cautela.
                </Notice>
              ) : null}

              {m.slots.length > 0 && (
                <div className="rec-stats">
                  <Stat label="Impresiones" value={int(totals.impressions)} hint={'Desde el ' + date(m.from)} />
                  <Stat label="Clics" value={int(totals.clicks)} />
                  <Stat
                    label="Tasa de clics"
                    value={pct(ratio(totals.clicks, totals.impressions))}
                    tone="brand"
                    hint={totals.impressions ? 'Clics por cada 100 impresiones' : 'Sin impresiones'}
                  />
                </div>
              )}
              <Card title={m.slots.length ? 'Resultados por sección' : undefined} padded={false}>
                {!m.slots.length ? (
                  <Empty
                    title="Aún no hay mediciones en este período"
                    body="Aquí aparecerán las vistas y los clics de compradores con sesión iniciada y personalización activa. Puedes consultar otro período."
                  />
                ) : (
                  <>
                    <Table
                      className="rec-table"
                      head={['Sección', 'Impresiones', 'Clics', 'Tasa de clics', 'Al carrito', 'Compras', 'Personas']}
                    >
                      {m.slots.map((s) => (
                        <tr key={s.slot} data-testid={`rec-slot-${s.slot}`}>
                          <Td className="font-semibold">{slotName(s.slot)}</Td>
                          <Td className="tabular">{int(s.impressions)}</Td>
                          <Td className="tabular">{int(s.clicks)}</Td>
                          <Td>
                            <div className="flex items-center gap-2.5">
                              <span className="tabular whitespace-nowrap">{pct(s.ctr_pct)}</span>
                              <span
                                aria-hidden
                                className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-sunken xl:block"
                              >
                                <span
                                  className="block h-full rounded-full bg-brand"
                                  style={{ width: `${Math.round((100 * (s.ctr_pct ?? 0)) / maxCtr)}%` }}
                                />
                              </span>
                            </div>
                          </Td>
                          <Td className="tabular">{int(s.added_to_cart)}</Td>
                          <Td className="tabular">{int(s.purchased)}</Td>
                          <Td className="tabular text-ink-2">{int(s.users)}</Td>
                        </tr>
                      ))}
                    </Table>
                    <details className="rec-info">
                      <summary>Cómo leer estas cifras</summary>
                      <p>
                        Se incluyen compradores con sesión iniciada y personalización activa. Las impresiones cuentan
                        cada vez que se muestra un producto.
                      </p>
                      <p>
                        En «Al carrito» y «Compras» contamos una vez a cada persona por producto y sección si actuó en
                        los siete días siguientes al clic. Las compras excluyen pedidos cancelados. Una misma compra
                        puede figurar en varias secciones.
                      </p>
                    </details>
                  </>
                )}
              </Card>

              {m.top_clicked.length ? (
                <Card title="Productos con más clics">
                  <ol className="flex flex-col gap-2.5" data-testid="rec-top">
                    {m.top_clicked.map((p, i) => (
                      <li key={p.id} className="rec-product">
                        <span className="tabular w-5 shrink-0 text-right text-[13px] font-bold text-ink-3">
                          {i + 1}
                        </span>
                        <span className="min-w-0 [overflow-wrap:anywhere]">{p.title}</span>
                        <span className="tabular shrink-0 text-ink-2">
                          {p.clicks === 1 ? '1 clic' : `${int(p.clicks)} clics`}
                        </span>
                      </li>
                    ))}
                  </ol>
                </Card>
              ) : null}
            </div>
          );
        })()
      )}

      {userId && <RankingEditor key={userId} actor={userId} />}
    </>
  );
}

function RankingEditor({ actor }: { actor: string }) {
  const toast = useToast();
  const saved = useQuery({
    queryKey: ['setting', 'ranking', actor],
    queryFn: () => run<RankingRow>(db('app_settings').select('key,value,updated_at').eq('key', 'ranking').single()),
  });
  const [edit, setEdit] = useState<{ base: RankingRow; draft: Ranking } | null>(null);
  const [review, setReview] = useState(false);
  const [locked, setLocked] = useState(false);
  const base = edit?.base ?? saved.data;
  const current = base?.value ?? {};
  const values = edit?.draft ?? displayRanking(current);
  const { valid, dirty, errors, defaults, value, lines } = inspectRanking(current, values);
  const leave = useLeaveForm();
  useUnsavedDraft(dirty && !locked);
  const reset = () => {
    setReview(false);
    setLocked(false);
    setEdit(null);
  };
  const change = (next: Ranking) => {
    if (base && !locked) setEdit({ base, draft: next });
  };
  return (
    <Card
      className="rec-ranking"
      title="Orden de «Para ti»"
      actions={
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={defaults || !base || locked}
          onClick={() => change(displayRanking(DEFAULTS))}
        >
          Valores de fábrica
        </Button>
      }
    >
      {!base ? (
        saved.isPending ? (
          <Loading rows={3} />
        ) : (
          <ErrorBox error={saved.error} onRetry={() => saved.refetch()} />
        )
      ) : (
        <form
          method="post"
          data-testid="ranking-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!locked && !review && dirty && valid) setReview(true);
          }}
        >
          <p className="text-sm text-ink-2">
            Un peso alto da más importancia a esa señal. El cero la desactiva. Los límites reparten el espacio entre
            tiendas y categorías.
          </p>
          {locked && (
            <div role="alert">
              <Notice tone="warning" title="Revisa la configuración actual">
                Conservamos tu propuesta en pantalla. Compara los valores antes de volver a editar.
              </Notice>
            </div>
          )}
          {['Señales de interés', 'Diversidad de la lista'].map((heading, index) => (
            <fieldset key={heading} disabled={locked} className="min-w-0">
              <legend className="font-semibold text-ink">{heading}</legend>
              <div className="rec-fields">
                {PARAMS.filter((p) => !!p.cap === !!index).map((p) => (
                  <Field key={p.key} label={p.label} hint={p.hint} error={errors[p.key]}>
                    <Input
                      className="tabular"
                      inputMode={p.cap ? 'numeric' : 'decimal'}
                      value={values[p.key]}
                      data-testid={'ranking-' + p.key}
                      onChange={(e) => change({ ...values, [p.key]: e.target.value })}
                    />
                  </Field>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="rec-actions">
            <p role="status">
              {dirty
                ? valid
                  ? lines.length === 1
                    ? '1 cambio sin guardar'
                    : lines.length + ' cambios sin guardar'
                  : 'Corrige los campos marcados.'
                : 'Los cambios se aplican a todos los compradores después de confirmarlos.'}
            </p>
            {!locked && (
              <Button
                disabled={!dirty || !valid || saved.isFetching || saved.isError}
                type="submit"
                data-testid="ranking-save"
              >
                Guardar pesos
              </Button>
            )}
            {dirty && (
              <Button
                size="sm"
                type="button"
                variant="secondary"
                onClick={() => {
                  if (locked) {
                    void saved.refetch();
                    reset();
                  } else leave(reset);
                }}
              >
                {locked ? 'Cargar configuración actual' : 'Descartar cambios'}
              </Button>
            )}
          </div>
          {saved.isError && <ErrorBox error={saved.error} onRetry={() => saved.refetch()} />}
          {review && (
            <RecordReview
              info={{
                title: 'Revisar recomendaciones',
                subject: 'Orden de «Para ti»',
                detail: 'Estos cambios se aplicarán a los próximos resultados para todos los compradores.',
                action: 'Aplicar cambios',
                lines,
              }}
              change={{
                table: 'app_settings',
                idKey: 'key',
                select: 'key,value,updated_at',
                row: base,
                values: { value },
              }}
              back={() => setReview(false)}
              blocked={() => {
                setLocked(true);
                setReview(false);
              }}
              done={() => {
                reset();
                toast.ok('Pesos guardados. Las próximas recomendaciones ya los usan.');
              }}
            />
          )}
        </form>
      )}
    </Card>
  );
}
