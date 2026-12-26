'use client';
import { useState, useId, useRef } from 'react';
import { photoTones, type PhotoTone } from '@kora/design-tokens';
import {
  type EditorialCard,
  type EditorialDraft,
  type Collection,
  toneLabel,
  inspectDraft,
  sectionSlug,
  venezuelaTime,
} from '@/lib/editorial';
import { readSections, sameEditorial, writeEditorial } from '@/lib/editorial-data';
import { usePanelDecision } from '@/lib/panel-decision';
import { useLeaveForm, useUnsavedDraft } from './DraftBoundary';
import { db, run } from '@/lib/kora';
import { Button, Dialog, Field, Input, Notice } from './ui';
import './configuration.css';

const invalidate = [
  'collections',
  'collection-names',
  'collection-products',
  'collection-members',
  'collection-search',
  'rec-metrics',
];
const printTime = (value: string | null) => {
  if (!value) return 'Sin límite';
  const [date, hour] = venezuelaTime(value).split('T');
  return date!.split('-').reverse().join('/') + ' · ' + hour;
};

export function ToneField({ value, onChange }: { value: PhotoTone; onChange: (tone: PhotoTone) => void }) {
  const group = useId();
  return (
    <fieldset className="editorial-tones">
      <legend>Tono de fondo</legend>
      <div>
        {(Object.keys(toneLabel) as PhotoTone[]).map((t) => (
          <label key={t}>
            <input type="radio" name={group} value={t} checked={t === value} onChange={() => onChange(t)} />
            <span style={{ background: photoTones[t]?.bg }} aria-hidden />
            {toneLabel[t]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function NewCollection({ done, close }: { done: (id: string) => void; close: () => void }) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [tone, setTone] = useState<PhotoTone>('sand');
  const [id] = useState(() => crypto.randomUUID());
  const next = useRef(0);
  const ask = useLeaveForm();
  const decision = usePanelDecision<string>({
    enabled: title.trim().length >= 3,
    verify: async (bound) => {
      const rows = await readSections(new AbortController().signal, bound);
      next.current = Math.max(0, rows.at(-1)?.sort ?? 0) + 1;
      return !rows.some((row) => row.id === id) && next.current <= 2147483647;
    },
    submit: async (bound) => {
      const values = {
        id,
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        tone,
        slug: sectionSlug(title) + '-' + id.slice(0, 8),
        sort: next.current,
        active: false,
      };
      try {
        const result = await run<{ id: string } | null>(
          db('collections', bound.client).insert(values).select('id').maybeSingle(),
        );
        if (result?.id !== id) throw new Error('Creación no confirmada');
      } catch (error) {
        await bound.assertCurrent();
        const found = await run<{ id: string; slug: string } | null>(
          db('collections', bound.client).select('id,slug').eq('id', id).maybeSingle(),
        );
        if (found?.id !== id || found.slug !== values.slug) throw error;
      }
      return id;
    },
    complete: done,
    invalidate,
  });
  useUnsavedDraft(!!(title || subtitle || tone !== 'sand') && !decision.issue);
  const exit = () => (decision.issue ? close() : ask(close));
  return (
    <Dialog
      open
      busy={decision.pending}
      onClose={exit}
      title="Nueva colección"
      footer={
        <>
          <Button variant="secondary" disabled={decision.pending} onClick={exit}>
            {decision.issue ? 'Entendido' : 'Cancelar'}
          </Button>
          {!decision.issue && (
            <Button disabled={title.trim().length < 3} onClick={decision.confirm} loading={decision.pending}>
              Crear oculta
            </Button>
          )}
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {decision.issue && (
          <div role="alert">
            <Notice tone="warning">{decision.issue}</Notice>
          </div>
        )}
        <p className="text-sm text-ink-2">Se creará oculta. Podrás agregar productos y elegir cuándo mostrarla.</p>
        <fieldset disabled={decision.pending || !!decision.issue} className="grid min-w-0 gap-4">
          <Field label="Título" hint="Entre 3 y 80 caracteres.">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder="Ideas para regalar"
            />
          </Field>
          <Field label="Subtítulo" hint="Opcional">
            <Input value={subtitle} maxLength={80} onChange={(e) => setSubtitle(e.target.value)} />
          </Field>
          <ToneField value={tone} onChange={setTone} />
        </fieldset>
      </div>
    </Dialog>
  );
}

function differences(d: EditorialDraft, cards: EditorialCard[]) {
  const prev = d.section;
  const { items, sections, values } = inspectDraft(d);
  const fields: Record<keyof typeof values, string> = {
    title: 'Título',
    subtitle: 'Subtítulo',
    tone: 'Fondo',
    active: 'Estado',
    starts_at: 'Inicio en Venezuela',
    ends_at: 'Fin en Venezuela',
  };
  const lines: { label: string; before?: string; after: string | string[] }[] = [];
  function display(c: Collection, key: keyof typeof values) {
    if (key === 'tone') return toneLabel[c.tone];
    if (key === 'starts_at' || key === 'ends_at') return printTime(c[key]);
    if (key === 'active') return c.active ? 'Activada' : 'Oculta';
    return c[key] || 'Sin subtítulo';
  }
  for (const key of Object.keys(values) as (keyof typeof values)[])
    lines.push({ label: fields[key], before: display(prev, key), after: display({ ...prev, ...values }, key) });
  const name = (id: string) => cards.find((c) => c.id === id)?.title ?? 'Producto · ' + id.slice(-6);
  for (const item of items.added)
    lines.push({ label: 'Agregar a la colección', after: name(item.id) + ' · puesto ' + (d.ids.indexOf(item.id) + 1) });
  for (const item of items.missing) lines.push({ label: 'Quitar de esta colección', after: name(item.id) });
  if (items.changes.length) lines.push({ label: 'Nuevo orden de productos', after: d.ids.map(name) });
  if (sections.changes.length)
    lines.push({
      label: 'Orden de las colecciones',
      after: d.order.map((id) =>
        id === d.section.id ? d.title.trim() : (d.base.find((c) => c.id === id)?.title ?? 'Colección'),
      ),
    });
  return lines;
}
export function EditorialReview({
  draft,
  cards,
  deleting,
  back,
  blocked,
  done,
}: {
  draft: EditorialDraft;
  cards: EditorialCard[];
  deleting: boolean;
  back: () => void;
  blocked: () => void;
  done: () => void;
}) {
  const [{ d, source }] = useState(() => ({ d: draft, source: cards }));
  const [count, setCount] = useState(0);
  const change = inspectDraft(d);
  const lines = differences(d, source);
  const decision = usePanelDecision({
    enabled: deleting ? !change.dirty : change.dirty && change.valid,
    verify: (bound) => sameEditorial(bound, d, source, deleting),
    submit: (bound) => writeEditorial(bound, d, deleting, setCount),
    invalidate,
    complete: done,
    staleMessage:
      'La colección, sus productos o el orden cambiaron. No se guardó esta propuesta. Revisa la versión actual antes de continuar.',
  });
  const exit = decision.issue ? blocked : back;
  return (
    <Dialog
      open
      title={deleting ? 'Eliminar colección' : 'Revisar cambios'}
      busy={decision.pending}
      onClose={exit}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={exit} disabled={decision.pending}>
            {decision.issue ? 'Entendido' : deleting ? 'Cancelar' : 'Volver'}
          </Button>
          {!decision.issue && (
            <Button variant={deleting ? 'danger' : 'primary'} onClick={decision.confirm} loading={decision.pending}>
              {deleting ? 'Eliminar' : 'Guardar cambios'}
            </Button>
          )}
        </>
      }
    >
      <div className="editorial-summary">
        {decision.issue && (
          <div role="alert">
            <Notice tone="warning">
              {decision.issue}
              {!!count && (
                <p>
                  Se confirmaron {count} de {change.actions} operaciones. Comprueba qué cambios quedaron guardados.
                </p>
              )}
            </Notice>
          </div>
        )}
        <h3>{d.section.title}</h3>
        {deleting ? (
          <p>
            La colección dejará de aparecer en la tienda y en la app. Se perderán su programación y su selección de
            productos. Los productos seguirán en el catálogo. Puedes ocultarla si prefieres conservarla.
          </p>
        ) : (
          <>
            <p>
              {change.sections.changes.length ? 'El nuevo orden afectará a la lista de colecciones. ' : ''}Los cambios
              se mostrarán según el calendario y el estado de cada producto.
            </p>
            <dl className="config-summary">
              {lines.map((line, i) => (
                <div key={i}>
                  <dt>{line.label}</dt>
                  {line.before !== undefined && <dd className="config-before">Antes · {line.before}</dd>}
                  <dd>
                    {Array.isArray(line.after) ? (
                      <ol>
                        {line.after.map((name, index) => (
                          <li key={index}>{name}</li>
                        ))}
                      </ol>
                    ) : (
                      line.after
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {decision.pending && change.actions > 1 && (
          <p role="status">
            Cambios confirmados · {count} de {change.actions}
          </p>
        )}
      </div>
    </Dialog>
  );
}
