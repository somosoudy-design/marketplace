'use client';
import type { Category } from '@kora/api';
import { RISK_LABEL } from '@kora/core';
import {
  categorySymbol,
  categorySymbolLabels,
  knownCategorySymbol,
  photoTones,
  type CategorySymbol,
} from '@kora/design-tokens';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  ExternalLink,
  Cpu,
  PlugZap,
  Cable,
  BatteryCharging,
  Headphones,
  Sparkles,
  Heart,
  Sun,
  Brush,
  Toothbrush,
  Scissors,
  Package,
  Zap,
  Lamp,
  PawPrint,
  Watch,
  ShoppingBag,
  Shirt,
  House,
  Camera,
  Gift,
  Smartphone,
  Tag,
  MonitorSmartphone,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useToast } from '@/components/toast';
import { useLeaveForm, useUnsavedDraft } from '@/components/DraftBoundary';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  Notice,
  PageHeader,
  Select,
  Table,
  Td,
  Toggle,
} from '@/components/ui';
import { koraForActor, run } from '@/lib/kora';
import { useAuth } from '@/lib/auth';
import { ugcOwner } from '@/lib/ugc-owner';
import { categoryTree, draftFor, toneFor, tones, validateCategory } from '@/lib/category-edit';

const symbols = {
  cpu: Cpu,
  'plug-zap': PlugZap,
  cable: Cable,
  'battery-charging': BatteryCharging,
  headphones: Headphones,
  sparkles: Sparkles,
  heart: Heart,
  sun: Sun,
  brush: Brush,
  toothbrush: Toothbrush,
  scissors: Scissors,
  package: Package,
  zap: Zap,
  lamp: Lamp,
  'paw-print': PawPrint,
  watch: Watch,
  'shopping-bag': ShoppingBag,
  shirt: Shirt,
  house: House,
  camera: Camera,
  gift: Gift,
  smartphone: Smartphone,
  tag: Tag,
  'monitor-smartphone': MonitorSmartphone,
} satisfies Record<CategorySymbol, LucideIcon>;

type Pending = { kind: 'active' | 'requires_review'; cat: Category };
type Change = { cat: Category | null; data: Partial<Omit<Category, 'created_at' | 'id'>> & Pick<Category, 'name' | 'slug'> };
const categoryPath = (slug: string) => '/buscar?category=' + encodeURIComponent(slug);
function SymbolTile({ cat }: { cat: Pick<Category, 'slug' | 'icon' | 'tone'> }) {
  const Icon = symbols[categorySymbol(cat.icon, cat.slug)];
  const tone = toneFor(cat.tone);
  return (
    <span
      className="inline-grid size-11 shrink-0 place-items-center rounded-xl"
      style={{ backgroundColor: photoTones[tone].bg, color: tone === 'night' ? '#fff' : '#262131' }}
    >
      <Icon size={23} aria-hidden />
    </span>
  );
}
function useCategoryMutation(done: () => void) {
  const qc = useQueryClient();
  const { userId, isAdmin } = useAuth();
  const owner = ugcOwner.snapshot();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ cat, data }: Change) => {
      if (!userId || !isAdmin || owner !== ugcOwner.snapshot())
        throw new Error('Tu sesión cambió. Vuelve a abrir las categorías.');
      const { client, assertCurrent } = await koraForActor(userId);
      await assertCurrent();
      if (owner !== ugcOwner.snapshot()) throw new Error('Tu sesión cambió. Vuelve a abrir las categorías.');
      if (cat) {
        // This table has no version stamp. Only update the row whose editable fields we actually reviewed.
        const values: Partial<Change['data']> = { ...data };
        for (const key of Object.keys(values) as (keyof typeof values)[]) {
          if (cat[key] === values[key]) delete values[key];
        }
        if (!Object.keys(values).length) return;
        let query = client
          .from('categories')
          .update(values)
          .eq('id', cat.id)
          .eq('name', cat.name)
          .eq('slug', cat.slug)
          .eq('sort', cat.sort)
          .eq('tone', cat.tone)
          .eq('active', cat.active)
          .eq('risk_level', cat.risk_level)
          .eq('requires_review', cat.requires_review);
        query = cat.icon === null ? query.is('icon', null) : query.eq('icon', cat.icon);
        query = cat.parent_id === null ? query.is('parent_id', null) : query.eq('parent_id', cat.parent_id);
        const saved = await run<{ id: string } | null>(query.select('id').maybeSingle());
        if (!saved || saved.id !== cat.id) {
          void qc.invalidateQueries({ queryKey: ['admin-categories'] });
          throw new Error(
            'La categoría cambió o dejó de estar disponible. Conservamos tus ajustes para que puedas revisarlos.',
          );
        }
      } else {
        await run(client.from('categories').insert(data).select('id').single());
      }
      await assertCurrent();
    },
    onSuccess: () => {
      if (owner !== ugcOwner.snapshot()) return;
      void qc.invalidateQueries({ queryKey: ['admin-categories'] });
      void qc.invalidateQueries({ queryKey: ['categories-index'] });
      toast.ok('Categoría guardada.');
      done();
    },
  });
}

export default function CategoriesPage() {
  const { userId, isAdmin } = useAuth();
  const [edit, setEdit] = useState<Category | null | undefined>(undefined);
  const [pending, setPending] = useState<Pending | null>(null);
  const [term, setTerm] = useState('');
  const q = useQuery({
    queryKey: ['admin-categories', userId],
    enabled: !!userId && isAdmin,
    queryFn: async () => {
      const { client, assertCurrent } = await koraForActor(userId!);
      const result = await run<Category[]>(client.from('categories').select('*').order('sort'));
      await assertCurrent();
      return result;
    },
  });
  const toggle = useCategoryMutation(() => setPending(null));
  const rows = categoryTree(q.data ?? [], term);
  const toggleTitle = pending
    ? pending.kind === 'active'
      ? pending.cat.active
        ? 'Ocultar categoría'
        : 'Mostrar categoría'
      : pending.cat.requires_review
        ? 'Quitar revisión adicional'
        : 'Exigir revisión'
    : 'Cambiar categoría';
  function ask(cat: Category, kind: Pending['kind']) {
    toggle.reset();
    setPending({ cat, kind });
  }
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Categorías"
        actions={
          <Button icon={Plus} disabled={!q.data} onClick={() => setEdit(null)}>
            Nueva categoría
          </Button>
        }
      />
      <Card padded={false}>
        {q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <ErrorBox error={q.error} onRetry={() => void q.refetch()} />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
              <Input
                type="search"
                className="min-w-0 flex-1 basis-56"
                aria-label="Buscar categorías"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Nombre o enlace"
              />
              <span className="text-sm font-semibold text-ink-2" role="status">
                {rows.length} de {q.data.length}
              </span>
            </div>
            {rows.length ? (
              <Table head={['Categoría', 'Orden', 'Riesgo', 'Revisión obligatoria', 'Visible', '']}>
                {rows.map(({ cat: c, parent }) => {
                  const required = c.risk_level !== 'low';
                  return (
                    <tr key={c.id}>
                      <Td>
                        <div className="flex min-w-0 items-center gap-3">
                          <SymbolTile cat={c} />
                          <div className="min-w-0 [overflow-wrap:anywhere]">
                            {parent ? <p className="text-[13px] text-ink-2">{parent.name}</p> : null}
                            <p className="font-semibold">{c.name}</p>
                            {c.active ? (
                              <a
                                className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
                                href={'https://mayami.app' + categoryPath(c.slug)}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Ver en tienda <ExternalLink size={13} aria-hidden />
                                <span className="sr-only"> {c.name} en otra pestaña</span>
                              </a>
                            ) : (
                              <p className="text-[13px] text-ink-2">Oculta</p>
                            )}
                          </div>
                        </div>
                      </Td>
                      <Td className="tabular">{c.sort}</Td>
                      <Td>
                        <Badge tone={required ? 'warning' : 'neutral'}>
                          {RISK_LABEL[c.risk_level] ?? 'Por revisar'}
                        </Badge>
                      </Td>
                      <Td>
                        {required ? (
                          <span className="text-sm font-medium text-ink-2">Siempre</span>
                        ) : (
                          <Toggle
                            label={'Revisión obligatoria en ' + c.name}
                            checked={c.requires_review}
                            disabled={toggle.isPending}
                            onChange={() => ask(c, 'requires_review')}
                          />
                        )}
                      </Td>
                      <Td>
                        <Toggle
                          label={'Mostrar ' + c.name}
                          checked={c.active}
                          disabled={toggle.isPending}
                          onChange={() => ask(c, 'active')}
                        />
                      </Td>
                      <Td className="text-right">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setEdit(c)}
                          aria-label={'Editar ' + c.name}
                        >
                          Editar
                        </Button>
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            ) : (
              <Empty
                title={term ? 'Sin categorías para esa búsqueda' : 'Todavía no hay categorías'}
                action={
                  term ? (
                    <Button variant="secondary" onClick={() => setTerm('')}>
                      Borrar búsqueda
                    </Button>
                  ) : undefined
                }
              />
            )}
          </>
        )}
      </Card>
      {edit !== undefined && <EditDialog cat={edit} all={q.data ?? []} onClose={() => setEdit(undefined)} />}
      {pending && (
        <Dialog
          open
          busy={toggle.isPending}
          title={toggleTitle}
          onClose={() => setPending(null)}
          footer={
            <>
              <Button variant="secondary" disabled={toggle.isPending} onClick={() => setPending(null)}>
                Cancelar
              </Button>
              <Button
                loading={toggle.isPending}
                disabled={toggle.isError}
                onClick={() =>
                  toggle.mutate({
                    cat: pending.cat,
                    data: {
                      name: pending.cat.name,
                      slug: pending.cat.slug,
                      [pending.kind]: !pending.cat[pending.kind],
                    },
                  })
                }
              >
                {toggleTitle}
              </Button>
            </>
          }
        >
          <p className="mb-2 font-semibold [overflow-wrap:anywhere]">{pending.cat.name}</p>
          <p>
            {pending.kind === 'active'
              ? pending.cat.active
                ? 'Dejará de aparecer entre las categorías disponibles para los compradores.'
                : 'Estará disponible en la tienda cuando tenga productos publicados.'
              : pending.cat.requires_review
                ? 'Se aplicarán las demás reglas de publicación de la tienda.'
                : 'Sus productos pasarán por revisión antes de publicarse.'}
          </p>
          {toggle.isError ? <ErrorBox error={toggle.error} /> : null}
        </Dialog>
      )}
    </>
  );
}

function EditDialog({ cat, all, onClose }: { cat: Category | null; all: Category[]; onClose: () => void }) {
  const [base, setBase] = useState(cat);
  const [initial, setInitial] = useState(() => draftFor(cat, all.length));
  const [draft, setDraft] = useState(initial);
  const [ack, setAck] = useState(false);
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const leave = useLeaveForm();
  const changed = JSON.stringify(initial) !== JSON.stringify(draft);
  useUnsavedDraft(changed);
  const { value, errors, ok, linkChanged } = validateCategory(draft, base, all);
  const save = useCategoryMutation(onClose);
  const parents = all.filter((row) => row.id !== base?.id && (!row.parent_id || row.id === base?.parent_id));
  const children = base && all.some((row) => row.parent_id === base.id);
  const live = base && all.find((row) => row.id === base.id);
  const newer = !!(
    (base && live && JSON.stringify(draftFor(live, 0)) !== JSON.stringify(initial)) ||
    (base && live && (base.active !== live.active || base.requires_review !== live.requires_review))
  );
  const [acceptedMerge, setAcceptedMerge] = useState(false);
  const acknowledgeLatest = () => {
    if (!live) return;
    const fresh = draftFor(live, 0);
    const pending = Object.fromEntries(
      Object.entries(draft).filter(([key, v]) => initial[key as keyof typeof initial] !== v),
    );
    setBase(live);
    setInitial(fresh);
    setDraft({ ...fresh, ...pending });
    setAck(false);
    setAcceptedMerge(false);
    save.reset();
  };
  const submit = () => {
    if (save.isPending || newer || !changed) return;
    setTried(true);
    if (!ok || (linkChanged && !ack)) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:enabled')?.focus());
      return;
    }
    save.mutate({ cat: base, data: value });
  };
  const currentTone = toneFor(draft.tone);
  return (
    <Dialog
      open
      busy={save.isPending}
      onClose={() => (changed ? leave(onClose) : onClose())}
      title={base ? `Editar ${base.name}` : 'Nueva categoría'}
      footer={
        <Button
          type="submit"
          form="category-fields"
          disabled={!changed || newer || (!!base && !live)}
          loading={save.isPending}
        >
          Guardar categoría
        </Button>
      }
    >
      <form
        ref={form}
        noValidate
        id="category-fields"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset disabled={save.isPending} className="grid min-w-0 gap-4">
          <Field label="Nombre" error={tried ? errors.name : null}>
            <Input
              autoFocus
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Ej. Audio"
            />
          </Field>
          <div className="flex items-center gap-3 rounded-2xl bg-sunken p-3">
            <SymbolTile cat={value} />
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <p className="font-bold">{value.name || 'Vista previa'}</p>
              <p className="text-[13px] text-ink-2">
                {value.slug ? 'mayami.app' + categoryPath(value.slug) : 'El enlace se crea a partir del nombre.'}
              </p>
            </div>
          </div>
          <Field
            label="Enlace de la categoría"
            error={errors.slug && (tried || value.slug.length > 1) ? errors.slug : null}
            hint="Puedes dejarlo vacío para usar el nombre."
          >
            <Input
              autoCapitalize="none"
              spellCheck={false}
              placeholder={value.slug || 'audio'}
              value={draft.slug}
              onChange={(e) => {
                setDraft({ ...draft, slug: e.target.value });
                setAck(false);
              }}
            />
          </Field>
          {linkChanged && (
            <label className="flex items-start gap-2 text-sm">
              <input
                className="mt-1"
                aria-invalid={(tried && !ack) || undefined}
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
              />{' '}
              Entiendo que los enlaces compartidos con la dirección anterior pueden dejar de abrir esta categoría.
            </label>
          )}
          <Field
            label="Ubicación"
            error={tried ? errors.parent_id : null}
            hint={children ? 'Tiene subcategorías. Debe seguir siendo principal.' : undefined}
          >
            <Select
              value={draft.parent_id ?? ''}
              disabled={!!children}
              onChange={(e) => setDraft({ ...draft, parent_id: e.target.value || null })}
            >
              <option value="">Categoría principal</option>
              {parents.map((c) => (
                <option key={c.id} value={c.id}>
                  {'Dentro de ' + c.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <Field label="Icono">
              <Select value={draft.icon ?? ''} onChange={(e) => setDraft({ ...draft, icon: e.target.value || null })}>
                <option value="">Automático</option>
                {draft.icon && !knownCategorySymbol(draft.icon) ? (
                  <option value={draft.icon}>Conservar icono actual</option>
                ) : null}
                {Object.entries(categorySymbolLabels)
                  .sort((a, b) => a[1].localeCompare(b[1], 'es'))
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Tono de fondo">
              <Select value={draft.tone} onChange={(e) => setDraft({ ...draft, tone: e.target.value })}>
                {currentTone !== draft.tone ? <option value={draft.tone}>Conservar tono actual</option> : null}
                {Object.entries(tones).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Orden" hint="Los números menores aparecen primero." error={tried ? errors.sort : null}>
              <Input
                inputMode="numeric"
                value={draft.sort}
                onChange={(e) => setDraft({ ...draft, sort: e.target.value })}
              />
            </Field>
            <Field label="Nivel de riesgo">
              <Select
                value={draft.risk_level}
                onChange={(e) => setDraft({ ...draft, risk_level: e.target.value as Category['risk_level'] })}
              >
                {Object.entries(RISK_LABEL).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {draft.risk_level !== 'low' || base?.requires_review ? (
            <Notice tone="warning">Los productos de esta categoría requieren revisión antes de publicarse.</Notice>
          ) : null}
          {base && !live ? (
            <Notice tone="warning">Esta categoría ya no está disponible. Se conserva lo escrito.</Notice>
          ) : null}
          {newer && live ? (
            <div className="grid gap-3" role="alert">
              <Notice tone="warning">
                Otra persona editó esta categoría. Revisa la versión actual antes de continuar.
              </Notice>
              {Object.entries(draftFor(live, 0))
                .filter(([key, v]) => initial[key as keyof typeof initial] !== v)
                .map(([key, v]) => (
                  <p key={key} className="text-sm [overflow-wrap:anywhere]">
                    {
                      (
                        {
                          name: 'Nombre',
                          slug: 'Enlace',
                          icon: 'Icono',
                          tone: 'Fondo',
                          sort: 'Orden',
                          parent_id: 'Ubicación',
                          risk_level: 'Riesgo',
                        } as Record<string, string>
                      )[key]
                    }{' '}
                    ·{' '}
                    {key === 'parent_id'
                      ? (all.find((c) => c.id === v)?.name ?? 'Categoría principal')
                      : key === 'risk_level'
                        ? RISK_LABEL[String(v)]
                        : key === 'icon' && knownCategorySymbol(v)
                          ? categorySymbolLabels[v]
                          : key === 'tone'
                            ? tones[toneFor(String(v))]
                            : v || 'Sin valor'}
                  </p>
                ))}
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={acceptedMerge} onChange={(e) => setAcceptedMerge(e.target.checked)} />{' '}
                Conservar mis campos editados sobre la versión actual
              </label>
              <Button type="button" variant="secondary" disabled={!acceptedMerge} onClick={acknowledgeLatest}>
                Revisar borrador
              </Button>
            </div>
          ) : save.isError ? (
            <ErrorBox error={save.error} />
          ) : null}
        </fieldset>
      </form>
    </Dialog>
  );
}
