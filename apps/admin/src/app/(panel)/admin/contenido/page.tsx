'use client';
import { photoTones } from '@kora/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/toast';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  Notice,
  PageHeader,
  Toggle,
} from '@/components/ui';
import { useLeaveForm, useUnsavedDraft } from '@/components/DraftBoundary';
import { EditorialProducts, MoveButtons } from '@/components/EditorialProducts';
import { EditorialReview, NewCollection, ToneField } from '@/components/EditorialReview';
import { useAuth } from '@/lib/auth';
import {
  type EditorialCard,
  type EditorialDraft,
  type Collection,
  emptyDraft,
  inspectDraft,
  sectionState,
  visibleCard,
} from '@/lib/editorial';
import { readSections, readMembers, readCards } from '@/lib/editorial-data';
import { moveCatalogPage } from '@/lib/product-filters';
import './editorial.css';

type Working = { draft: EditorialDraft; cards: EditorialCard[] };
type Mode = 'save' | 'delete';
const countOf = (row: Collection) => row.collection_products[0]?.count ?? 0;
export default function ContentPage() {
  const { userId } = useAuth();
  return userId ? <Workspace key={userId} actor={userId} /> : <Loading />;
}
function Workspace({ actor }: { actor: string }) {
  const toast = useToast();
  const leave = useLeaveForm();
  const [chosen, setChosen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Working | null>(null);
  const [review, setReview] = useState<Mode | null>(null);
  const [locked, setLocked] = useState(false);
  const [revision, setRevision] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const top = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState('');
  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);
  const list = useQuery({ queryKey: ['collections', actor], queryFn: ({ signal }) => readSections(signal) });
  const rows = editing?.draft.base ?? list.data ?? [];
  const selected = editing?.draft.section.id ?? chosen ?? rows[0]?.id;
  const section = rows.find((c) => c.id === selected);
  const members = useQuery({
    queryKey: ['collection-members', actor, selected],
    enabled: !!section,
    queryFn: ({ signal }) => readMembers(selected!, signal),
  });
  const memberIds = members.data?.map((p) => p.product_id) ?? [];
  const products = useQuery({
    queryKey: ['collection-products', actor, selected, memberIds],
    enabled: !!section && !!memberIds.length,
    queryFn: ({ signal }) => readCards(memberIds, signal),
  });
  const idsMatch = !!section && members.data?.length === countOf(section);
  const unavailable = list.isError || members.isError || (memberIds.length && products.isError);
  const ready = section && members.data && idsMatch && !unavailable && (!memberIds.length || products.data);
  const view =
    editing ?? (ready ? { draft: emptyDraft(rows, section!, members.data!), cards: products.data ?? [] } : null);
  const d = view?.draft;
  const check = d && inspectDraft(d);
  const dirty = !!check?.dirty;
  useUnsavedDraft(dirty && !locked);
  const clear = () => {
    setLocked(false);
    setReview(null);
    setEditing(null);
    setRevision((n) => n + 1);
    setPosition('');
  };
  function update(change: Partial<EditorialDraft>, extra?: EditorialCard) {
    if (!view || locked || review) return;
    const next = { ...view.draft, ...change };
    const cards = extra ? [...view.cards.filter((c) => c.id !== extra.id), extra] : view.cards;
    setEditing(inspectDraft(next).dirty ? { draft: next, cards } : null);
  }
  const select = (id: string) => {
    const pick = () => {
      if (id !== selected) {
        clear();
        setChosen(id);
      }
      requestAnimationFrame(() => moveCatalogPage(detail.current, () => {}));
    };
    if (id === selected) pick();
    else if (!locked) leave(pick);
  };
  const create = () =>
    leave(() => {
      clear();
      setCreating(true);
    });
  const reload = () => {
    clear();
    void list.refetch();
    if (section) void members.refetch();
    if (memberIds.length) void products.refetch();
  };
  const reviewChanges = (mode: Mode) => {
    if (!view || locked || review) return;
    setEditing(view);
    setReview(mode);
  };
  const byId = new Map(rows.map((c) => [c.id, c]));
  const positions = d?.order ?? rows.map((c) => c.id);
  const visibleCount = view ? view.cards.filter((c) => d?.ids.includes(c.id) && visibleCard(c)).length : 0;
  const cannotActivate = !!d?.active && !d.section.active && !visibleCount;
  const pending = list.isFetching || members.isFetching || products.isFetching;
  const current = d && check ? sectionState({ ...d.section, ...check.values }, clock) : null;

  return (
    <div className="editorial">
      <PageHeader
        eyebrow="Catálogo"
        title="Contenido editorial"
        description="Organiza las colecciones, sus productos y las fechas en que se mostrarán."
        actions={
          <Button disabled={locked || list.isPending || list.isError} icon={Plus} onClick={create}>
            Nueva colección
          </Button>
        }
      />
      {list.isError && <ErrorBox error={list.error} onRetry={() => list.refetch()} />}
      {!editing && list.isPending ? (
        <Loading />
      ) : !rows.length && !list.isError ? (
        <Card>
          <Empty
            title="Sin colecciones"
            body="Crea una selección de productos. Empezará oculta hasta que decidas activarla."
          />
        </Card>
      ) : (
        !!rows.length && (
          <>
            <div className="editorial-columns">
              <div ref={top} tabIndex={-1} className="editorial-anchor">
                <Card title="Colecciones" padded={false}>
                  <ol className="editorial-sections">
                    {positions.map((id, index) => {
                      const row = byId.get(id)!;
                      const open = id === selected;
                      const state = (open && current) || sectionState(row, clock);
                      const count = open && d ? d.ids.length : countOf(row);
                      return (
                        <li key={row.id} data-selected={open}>
                          <button
                            type="button"
                            className="editorial-pick"
                            aria-current={open ? 'true' : undefined}
                            disabled={locked}
                            onClick={() => select(row.id)}
                          >
                            <span
                              aria-hidden
                              data-dark={(open && d ? d.tone : row.tone) === 'night'}
                              style={{ background: photoTones[open && d ? d.tone : row.tone]?.bg }}
                            >
                              {index + 1}
                            </span>
                            <span>{open && d ? d.title.trim() || row.title : row.title}</span>
                          </button>
                          <div className="editorial-controls">
                            <div>
                              <Badge tone={state.tone}>{state.label}</Badge>
                              <small>{count === 1 ? '1 producto' : count + ' productos'}</small>
                            </div>
                            <fieldset className="min-w-0" disabled={!view || locked}>
                              <MoveButtons
                                title={'colección ' + row.title}
                                index={index}
                                ids={positions}
                                change={(order) => {
                                  update({ order });
                                  setPosition(
                                    row.title + ' · puesto ' + (order.indexOf(row.id) + 1) + ' de ' + order.length,
                                  );
                                }}
                              />
                            </fieldset>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                  <p className="sr-only" role="status">
                    {position}
                  </p>
                </Card>
              </div>

              <div ref={detail} tabIndex={-1} className="editorial-anchor">
                {view && d && check && current ? (
                  <fieldset disabled={locked} className="editorial-right">
                    <Card
                      title="Datos de la colección"
                      actions={
                        <Button
                          size="sm"
                          icon={ArrowUp}
                          variant="ghost"
                          className="editorial-go-up"
                          onClick={() => moveCatalogPage(top.current, () => {})}
                        >
                          Colecciones
                        </Button>
                      }
                    >
                      <div className="editorial-config">
                        <div className="editorial-preview" data-tone={d.tone}>
                          <span
                            className="editorial-swatch"
                            style={{ background: photoTones[d.tone]?.bg }}
                            aria-hidden
                          />
                          <div>
                            <strong>{d.title.trim() || 'Sin título'}</strong>
                            {d.subtitle.trim() && <p>{d.subtitle.trim()}</p>}
                            <small>
                              {visibleCount === 1 ? '1 producto publicado' : visibleCount + ' productos publicados'} ·{' '}
                              {current.label}
                            </small>
                          </div>
                        </div>
                        <div className="editorial-switch">
                          <span>Activar colección</span>
                          <Toggle
                            checked={d.active}
                            label="Activar colección"
                            onChange={(active) => update({ active })}
                          />
                        </div>
                        {cannotActivate ? (
                          <div role="alert">
                            <Notice tone="warning">
                              Agrega un producto publicado de una tienda activa para mostrar la colección. También
                              puedes guardarla oculta.
                            </Notice>
                          </div>
                        ) : d.active && current.label === 'Finalizada' ? (
                          <Notice tone="warning">
                            El período terminó. Ajusta la fecha de fin para volver a mostrarla.
                          </Notice>
                        ) : null}
                        <Field label="Título" error={check.errors.title}>
                          <Input maxLength={80} value={d.title} onChange={(e) => update({ title: e.target.value })} />
                        </Field>
                        <Field label="Subtítulo" hint="Opcional">
                          <Input
                            maxLength={80}
                            value={d.subtitle}
                            onChange={(e) => update({ subtitle: e.target.value })}
                          />
                        </Field>
                        <div className="editorial-dates">
                          <p>Horario de Venezuela · Fechas opcionales</p>
                          <Field label="Visible desde" error={check.errors.starts}>
                            <Input
                              type="datetime-local"
                              value={d.starts}
                              onChange={(e) => update({ starts: e.target.value })}
                            />
                          </Field>
                          <Field label="Visible hasta" error={check.errors.ends}>
                            <Input
                              type="datetime-local"
                              value={d.ends}
                              onChange={(e) => update({ ends: e.target.value })}
                            />
                          </Field>
                        </div>
                        <ToneField value={d.tone} onChange={(tone) => update({ tone })} />
                        <p className="text-[13px] text-ink-2">
                          Solo se muestran productos publicados de tiendas activas. El orden de las colecciones es
                          independiente de la campaña de portada.
                        </p>
                      </div>
                    </Card>
                    <EditorialProducts
                      key={selected + '-' + revision}
                      actor={actor}
                      ids={d.ids}
                      cards={view.cards}
                      change={(ids, added) => update({ ids }, added)}
                    />
                    <div className="editorial-delete">
                      <Button
                        variant="ghost"
                        icon={Trash2}
                        disabled={dirty || !!unavailable || pending}
                        onClick={() => reviewChanges('delete')}
                      >
                        Eliminar
                      </Button>
                      {dirty && <small>Antes de eliminar, guarda o descarta el borrador.</small>}
                    </div>
                  </fieldset>
                ) : !section ? (
                  <Card>
                    <Empty
                      title="La colección ya no está disponible"
                      body="Vuelve a la lista y elige otra colección."
                      action={<Button onClick={() => setChosen(null)}>Volver a la lista</Button>}
                    />
                  </Card>
                ) : unavailable ? (
                  <ErrorBox error={members.error ?? products.error ?? list.error} onRetry={reload} />
                ) : members.data && !idsMatch && !pending ? (
                  <Notice tone="warning">
                    La selección cambió mientras se cargaba.{' '}
                    <Button variant="ghost" onClick={reload}>
                      Actualizar colección
                    </Button>
                  </Notice>
                ) : (
                  <Loading />
                )}
              </div>
            </div>
            {locked ? (
              <div className="editorial-save">
                <p role="alert">Revisa la versión actual antes de volver a editar.</p>
                <Button variant="secondary" onClick={reload}>
                  Actualizar colección
                </Button>
              </div>
            ) : dirty && check ? (
              <div className="editorial-save">
                <p role="status">
                  {!check.valid
                    ? 'Revisa los campos marcados.'
                    : cannotActivate
                      ? 'Revisa la activación.'
                      : 'Cambios sin guardar'}
                </p>
                <Button variant="secondary" onClick={() => leave(clear)}>
                  Descartar
                </Button>
                <Button disabled={!check.valid || cannotActivate || pending} onClick={() => reviewChanges('save')}>
                  Revisar cambios
                </Button>
              </div>
            ) : null}
          </>
        )
      )}
      {creating && (
        <NewCollection
          close={() => setCreating(false)}
          done={(id) => {
            setCreating(false);
            setChosen(id);
            toast.ok('Colección creada y oculta. Agrega productos para continuar.');
            requestAnimationFrame(() => moveCatalogPage(detail.current, () => {}));
          }}
        />
      )}
      {review && editing && (
        <EditorialReview
          draft={editing.draft}
          cards={editing.cards}
          deleting={review === 'delete'}
          back={() => {
            if (review === 'delete') setEditing(null);
            setReview(null);
          }}
          done={() => {
            clear();
            if (review === 'delete') {
              setChosen(null);
              toast.ok('Colección eliminada. Los productos siguen en el catálogo.');
            } else toast.ok('Colección guardada.');
          }}
          blocked={() => {
            setReview(null);
            setLocked(true);
          }}
        />
      )}
    </div>
  );
}
