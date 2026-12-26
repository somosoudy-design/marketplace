'use client';
import { AVAILABILITY, priceFromCost, type Availability, type PriceBreakdown } from '@kora/core';
import { providerName } from '@kora/core/import';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Globe, ImagePlus, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useImportPricing } from '@/components/Settings';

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
  Select,
  Table,
  Td,
  Textarea,
  type Tone,
} from '@/components/ui';
import { ago, money } from '@/lib/format';
import { useCategoriesIndex, useStoresIndex } from '@/lib/hooks';
import { apiPost, db, run } from '@/lib/kora';
import { gapRates, pct, useGap } from '@/lib/pricing';
import { useAuth } from '@/lib/auth';
import { Pagination } from '@/components/Pagination';
import { useLeaveForm, useUnsavedDraft } from '@/components/DraftBoundary';
import { ImportReview, type Creation } from '@/components/ImportReview';
import { moveCatalogPage } from '@/lib/product-filters';
import {
  importNumber as num,
  consistentPrices,
  variantIssues,
  imageIssue,
  validImportPhoto,
  PRICE,
  host,
  importLink,
  draftFrom,
  type ImportRow,
  type Draft,
  type ImportStatus,
  type Provider,
} from '@/lib/import-review';
import './importer.css';

const STATUS: Record<ImportStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Leyendo', tone: 'info' },
  extracted: { label: 'Listo para revisar', tone: 'brand' },
  manual_required: { label: 'Carga manual', tone: 'warning' },
  failed: { label: 'Sin datos legibles', tone: 'danger' },
  published: { label: 'Producto creado', tone: 'success' },
};
const SALE_AVAILABILITY: Availability[] = ['on_order', 'available', 'reservable', 'in_transit'];
const pageSize = 20;

function editor(productId: string, storeId: string) {
  return '/admin/productos/editar?id=' + encodeURIComponent(productId) + '&store=' + encodeURIComponent(storeId);
}
function Source({ url }: { url: string }) {
  const href = importLink(url);
  return href ? (
    <a
      href={href}
      referrerPolicy="no-referrer"
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium hover:text-brand"
    >
      {host(url)} <ExternalLink className="inline" size={13} aria-hidden />
    </a>
  ) : (
    <span>Enlace no disponible</span>
  );
}
export default function ImportPage() {
  const { userId } = useAuth();
  return userId ? <Importer key={userId} actor={userId} /> : <Loading />;
}
function Importer({ actor }: { actor: string }) {
  const qc = useQueryClient();
  const stores = useStoresIndex();
  const cats = useCategoriesIndex();
  const [url, setUrl] = useState('');
  const [filter, setFilter] = useState<ImportStatus | ''>('');
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState<{ initial: Draft; message: string | null; provider: Provider | null } | null>(
    null,
  );
  const [created, setCreated] = useState<Creation | null>(null);
  const reading = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const active = stores.list.filter((s) => s.status === 'active');
  const platform = active.find((s) => s.kind === 'platform')?.id ?? (active.length === 1 ? active[0]!.id : '');
  const recent = useQuery({
    queryKey: ['url-imports', actor, page, filter],
    enabled: !current,
    queryFn: ({ signal }) => {
      let q = db('url_imports').select('id,url,provider,status,extracted,message,product_id,created_at');
      if (filter) q = q.eq('status', filter);
      return run<ImportRow[]>(
        q
          .order('created_at', { ascending: false })
          .order('id')
          .range(page * pageSize, (page + 1) * pageSize)
          .abortSignal(signal),
      );
    },
  });
  const rows = recent.data?.slice(0, pageSize) ?? [];
  const published = rows.flatMap((r) => (r.status === 'published' && r.product_id ? [r.product_id] : []));
  const links = useQuery({
    queryKey: ['import-products', actor, published],
    enabled: !current && published.length > 0,
    queryFn: ({ signal }) =>
      run<{ id: string; store_id: string }[]>(
        db('products').select('id,store_id').in('id', published).abortSignal(signal),
      ),
  });
  const open = (row: ImportRow, provider: Provider | null) => {
    setCreated(null);
    setError('');
    setCurrent({ initial: draftFrom(row, platform), provider, message: row.message });
    moveCatalogPage(top.current, () => {});
  };
  const close = (value?: Creation) => {
    setCurrent(null);
    if (value) {
      setCreated(value);
      setUrl('');
      setFilter('');
      setPage(0);
    }
    moveCatalogPage(top.current, () => {});
  };
  const read = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: (address: string) =>
      apiPost<{ import: ImportRow; provider: Provider }>('/api/import', { url: address }, actor),
    onSuccess: (response) => {
      if (!response?.import?.id || !importLink(response.import.url)) {
        setError('No recibimos el borrador. Revisa el historial antes de volver a leer la página.');
        return;
      }
      open(response.import, response.provider);
    },
    onError: () =>
      setError('No pudimos leer la página. Comprueba el enlace y revisa el historial antes de repetir la lectura.'),
    onSettled: () => {
      reading.current = false;
      void qc.invalidateQueries({ queryKey: ['url-imports'] });
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (reading.current || current || !url.trim()) return;
    const safe = importLink(url);
    if (!safe) {
      setError('Usa un enlace público del producto, sin credenciales.');
      return;
    }
    setError('');
    setCreated(null);
    reading.current = true;
    read.mutate(safe);
  };
  const unavailable = stores.isPending || cats.isPending || !!stores.error || !!cats.error;
  return (
    <div ref={top} tabIndex={-1} className="import-screen scroll-mt-24 outline-none">
      <PageHeader
        eyebrow="Catálogo"
        title="Importar por URL"
        description={
          current
            ? undefined
            : 'Pega un enlace, revisa los datos y elige el precio de venta. La ficha pasa por moderación antes de hacerse visible.'
        }
      />
      {(stores.error || cats.error) && (
        <ErrorBox
          error={stores.error ?? cats.error}
          onRetry={() => {
            void stores.refetch();
            void cats.refetch();
          }}
        />
      )}
      {current ? (
        <DraftEditor
          key={current.initial.importId}
          {...current}
          status={current.initial.sourceStatus}
          stores={stores.list}
          categories={cats.list}
          onCancel={() => close()}
          onCreated={close}
        />
      ) : (
        <>
          {created && (
            <div className="mb-5" role="status">
              <Notice
                tone={created.cost === 'check' || created.cost === 'recovered' ? 'warning' : 'success'}
                title={
                  created.cost === 'recovered'
                    ? 'Esta importación ya tiene una ficha'
                    : 'Producto creado y enviado a moderación'
                }
              >
                «{created.title}».{' '}
                {created.cost === 'check'
                  ? 'No pudimos confirmar el costo interno. Compruébalo en la ficha antes de publicar. Evita importar el producto de nuevo.'
                  : created.cost === 'recovered'
                    ? 'Se perdió la confirmación. Revisa la ficha y los costos antes de continuar.'
                    : created.cost === 'saved'
                      ? 'El costo interno se guardó.'
                      : 'El precio queda en modo manual.'}{' '}
                <Link className="font-semibold underline" href={editor(created.productId, created.storeId)}>
                  Abrir ficha
                </Link>
              </Notice>
            </div>
          )}
          <Card className="mb-5">
            <form method="post" onSubmit={submit} className="flex flex-wrap items-end gap-3" noValidate>
              <Field label="Enlace del producto" className="min-w-0 flex-[1_1_280px]" error={error || null}>
                <Input
                  type="url"
                  inputMode="url"
                  required
                  placeholder="https://…"
                  value={url}
                  disabled={read.isPending}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setError('');
                  }}
                />
              </Field>
              <Button
                className="max-sm:w-full"
                type="submit"
                icon={Globe}
                loading={read.isPending}
                disabled={!url.trim() || unavailable}
              >
                Leer página
              </Button>
            </form>
            <p className="mt-3 text-[13px] text-ink-3">
              Solo leemos la vista previa pública. Si el sitio restringe la lectura, podrás completar el borrador a
              mano.
            </p>
          </Card>
          <div ref={results} tabIndex={-1} className="scroll-mt-24 outline-none">
            <Card
              title="Importaciones recientes"
              padded={false}
              actions={
                <Select
                  aria-label="Estado de importación"
                  value={filter}
                  onChange={(e) => {
                    setPage(0);
                    setFilter(e.target.value as ImportStatus | '');
                  }}
                >
                  <option value="">Todos los estados</option>
                  {Object.entries(STATUS).map(([key, v]) => (
                    <option key={key} value={key}>
                      {v.label}
                    </option>
                  ))}
                </Select>
              }
            >
              {recent.isPending ? (
                <Loading />
              ) : recent.isError ? (
                <ErrorBox error={recent.error} onRetry={() => recent.refetch()} />
              ) : !rows.length ? (
                <Empty
                  title={filter || page ? 'Sin importaciones en esta vista' : 'Aún no hay importaciones'}
                  body={
                    filter || page
                      ? 'Prueba con otro estado o vuelve a la página anterior.'
                      : 'Pega el enlace de un producto para empezar.'
                  }
                />
              ) : (
                <Table className="import-table" head={['Origen', 'Estado', 'Detalle', '']}>
                  {rows.map((r) => {
                    const record = links.data?.find((p) => p.id === r.product_id);
                    return (
                      <tr key={r.id}>
                        <Td>
                          <span className="block font-semibold">{providerName(r.provider)}</span>
                          <span className="text-[13px] text-ink-3">
                            <Source url={r.url} />
                          </span>
                        </Td>
                        <Td>
                          <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                          <span className="mt-1 block text-xs text-ink-3">{ago(r.created_at)}</span>
                        </Td>
                        <Td>
                          <span className="line-clamp-3">{r.extracted?.title || r.message || '—'}</span>
                        </Td>
                        <Td className="text-right">
                          {r.status === 'published' ? (
                            <Link
                              className="font-semibold text-brand"
                              href={record ? editor(record.id, record.store_id) : '/admin/productos'}
                            >
                              {record ? 'Abrir ficha' : 'Ver en moderación'}
                            </Link>
                          ) : r.status !== 'pending' && importLink(r.url) ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={unavailable || read.isPending}
                              onClick={() => open(r, null)}
                            >
                              {r.status === 'extracted' ? 'Revisar' : 'Completar a mano'}
                            </Button>
                          ) : null}
                        </Td>
                      </tr>
                    );
                  })}
                </Table>
              )}
            </Card>
            <Pagination
              label="importaciones"
              page={page}
              more={(recent.data?.length ?? 0) > pageSize}
              busy={recent.isFetching}
              change={(n) => moveCatalogPage(results.current, () => setPage(n))}
            />
          </div>
        </>
      )}
    </div>
  );
}
function DraftEditor({
  initial,
  provider,
  status,
  message,
  stores,
  categories,
  onCancel,
  onCreated,
}: {
  initial: Draft;
  provider: Provider | null;
  status?: ImportStatus;
  message: string | null;
  stores: { id: string; name: string; kind: string; status: string }[];
  categories: {
    id: string;
    name: string;
    parent_id: string | null;
    risk_level: string;
    requires_review: boolean;
    active: boolean;
  }[];
  onCancel: () => void;
  onCreated: (value: Creation) => void;
}) {
  const leave = useLeaveForm();
  const [review, setReview] = useState(false);
  const [locked, setLocked] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [checking, setChecking] = useState(false);
  const previews = useRef(new Set<string>());
  const editorEl = useRef<HTMLDivElement>(null);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    const owned = previews.current;
    return () => {
      alive.current = false;
      for (const preview of owned) URL.revokeObjectURL(preview);
      owned.clear();
    };
  }, []);

  const [d, setD] = useState<Draft>(initial);
  const [tried, setTried] = useState(false);

  useUnsavedDraft(d !== initial);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setD((prev) => {
      const next = { ...prev, [key]: value };
      if (['price', 'variants', 'weight', 'cost', 'saveCost', 'storeId'].includes(key)) next.follow = false;
      if ((key === 'cost' && !next.cost.trim()) || key === 'storeId') next.saveCost = false;
      return next;
    });

  const catOptions = useMemo(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    return categories
      .filter((c) => c.active)
      .map((c) => ({
        id: c.id,
        label: c.parent_id ? `${byId.get(c.parent_id)?.name ?? ''} › ${c.name}` : c.name,
        sensitive: c.requires_review || c.risk_level !== 'low',
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'es'));
  }, [categories]);

  const included = d.images.filter((i) => i.include);

  const store = stores.find((s) => s.id === d.storeId && s.status === 'active');
  const category = categories.find((c) => c.active && c.id === d.categoryId);
  const problems = variantIssues(d.variants);
  const count = included.length + d.files.length;
  const errors = {
    title: d.title.trim().length < 3 ? 'Escribe un título de al menos 3 caracteres.' : null,
    storeId: !store ? 'Elige la tienda que venderá el producto.' : null,
    categoryId: !category ? 'Elige una categoría.' : null,
    price:
      !PRICE.test(d.price.trim()) || Number(d.price.replace(',', '.')) <= 0
        ? 'Indica nuestro precio de venta en USD (hasta 2 decimales).'
        : null,
    compareAt:
      d.compareAt.trim() &&
      (!PRICE.test(d.compareAt.trim()) || Number(d.compareAt.replace(',', '.')) <= Number(d.price.replace(',', '.')))
        ? 'Debe ser mayor que el precio de venta.'
        : null,
    weight: !/^\d{1,3}([.,]\d{1,3})?$/.test(d.weight.trim()) ? 'Peso inválido.' : null,
    cost:
      d.cost.trim() && (!PRICE.test(d.cost.trim()) || Number(num(d.cost)) <= 0 || Number(num(d.cost)) > 1000000)
        ? 'Usa un costo positivo de hasta 1.000.000 USD con dos decimales como máximo.'
        : null,
    variants: problems.find(Boolean)?.message,
    rights: imageIssue(d.images, d.files),
  };
  const valid = Object.values(errors).every((e) => !e);
  const sensitive = catOptions.find((c) => c.id === d.categoryId)?.sensitive;

  const pricing = useImportPricing();
  const gap = useGap();
  // the BCV price needs the day's gap; without one only what the product must bring in divisas is known
  const suggestion =
    pricing.rule && d.cost.trim() && !errors.cost && !errors.weight
      ? priceFromCost(
          { cost_usd: num(d.cost), weight_kg: num(d.weight) },
          pricing.rule,
          gap.current ? gapRates(gap.current) : { bcv: 1, usdt_ves: 1 },
        )
      : null;

  const autoAvailable = d.saveCost && !!gap.current && consistentPrices(d, suggestion?.price_usd);
  const addPhotos = async (files: File[]) => {
    setUploadError('');
    if (!files.length || checking) return;
    if (files.length + count > 8) {
      setUploadError('Puedes incluir hasta 8 imágenes. Quita alguna o selecciona menos archivos.');
      return;
    }
    if (files.some((file) => !validImportPhoto(file))) {
      setUploadError('Elige imágenes JPG, PNG o WebP de hasta 5 MB cada una.');
      return;
    }
    setChecking(true);
    const photos = files.map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { file, preview, rights: false };
    });
    try {
      await Promise.all(
        photos.map(async ({ preview }) => {
          const img = new Image();
          img.src = preview;
          await img.decode();
        }),
      );
      if (alive.current) setD((prev) => ({ ...prev, files: [...prev.files, ...photos] }));
    } catch {
      for (const { preview } of photos) {
        URL.revokeObjectURL(preview);
        previews.current.delete(preview);
      }
      if (alive.current)
        setUploadError('No pudimos abrir una de las imágenes. Revisa los archivos y vuelve a intentarlo.');
    } finally {
      if (alive.current) setChecking(false);
    }
  };
  function next() {
    if (locked || checking) return;
    setTried(true);
    if (valid) {
      setReview(true);
      return;
    }
    requestAnimationFrame(() => {
      const control = editorEl.current?.querySelector<HTMLElement>('[aria-invalid="true"],[data-error="true"]');
      control?.focus({ preventScroll: true });
      control?.scrollIntoView({ block: 'center' });
    });
  }
  const cancel = () => leave(onCancel);
  const addVariant = () => {
    set('variants', [...d.variants, { title: '', price: '', sku: '' }]);
    requestAnimationFrame(() =>
      editorEl.current
        ?.querySelectorAll<HTMLElement>('.import-variant input:first-of-type')
        [d.variants.length * 3]?.focus(),
    );
  };
  const st = status ?? (provider?.policy === 'manual' ? 'manual_required' : undefined);
  return (
    <div ref={editorEl} className="import-form">
      <Card
        className="mb-5"
        title={
          <span className="flex flex-wrap items-center gap-2">
            Borrador del producto {st ? <Badge tone={STATUS[st].tone}>{STATUS[st].label}</Badge> : null}
          </span>
        }
        actions={
          <Button size="sm" variant="ghost" onClick={cancel}>
            Cerrar
          </Button>
        }
      >
        <div className="mb-5 flex flex-col gap-3">
          <p className="text-sm text-ink-2">
            <Source url={d.url} />
            {provider ? <> · {provider.name}</> : d.provider ? <> · {providerName(d.provider)}</> : null}
          </p>
          {st === 'manual_required' ? (
            <Notice tone="warning" title="Este sitio se carga a mano">
              {message ?? provider?.note} Usa tus propias palabras y añade solo imágenes autorizadas.
            </Notice>
          ) : st === 'failed' ? (
            <Notice tone="danger" title="No obtuvimos datos de la página">
              {message ?? 'Completa el borrador a mano.'}
            </Notice>
          ) : (
            <Notice tone="info">Comprueba los datos de origen y adapta la descripción antes de enviar la ficha.</Notice>
          )}
          {d.refPrice ? (
            <p className="text-[13px] text-ink-3">
              Precio de referencia{' '}
              <span className="tabular font-semibold text-ink-2">
                {d.refCurrency ?? ''} {d.refPrice}
              </span>
              . Elige el precio de venta más abajo.
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Título" error={tried ? errors.title : null} className="md:col-span-2">
            <Input value={d.title} maxLength={140} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field label="Subtítulo o marca" hint="Opcional, hasta 140 caracteres.">
            <Input value={d.subtitle} maxLength={140} onChange={(e) => set('subtitle', e.target.value)} />
          </Field>
          <Field label="Tienda que lo vende" error={tried ? errors.storeId : null}>
            <Select value={d.storeId} onChange={(e) => set('storeId', e.target.value)}>
              <option value="">Elegir tienda</option>
              {stores.map((s) => (
                <option key={s.id} disabled={s.status !== 'active'} value={s.id}>
                  {s.name}
                  {s.kind === 'platform' ? ' (plataforma)' : ''}
                  {s.status !== 'active' ? ' · inactiva' : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Descripción" hint={`${d.description.length}/8000`} className="md:col-span-2">
            <Textarea
              rows={5}
              value={d.description}
              maxLength={8000}
              onChange={(e) => set('description', e.target.value)}
            />
          </Field>
          <Field
            label="Categoría"
            error={tried ? errors.categoryId : null}
            hint={sensitive ? 'Categoría sensible: requiere revisión antes de publicarse.' : undefined}
          >
            <Select value={d.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              <option value="">Elegir categoría</option>
              {catOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                  {c.sensitive ? ' · sensible' : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Disponibilidad">
            <Select value={d.availability} onChange={(e) => set('availability', e.target.value as Availability)}>
              {SALE_AVAILABILITY.map((a) => (
                <option key={a} value={a}>
                  {AVAILABILITY[a].label}
                </option>
              ))}
            </Select>
          </Field>
          <h3 className="md:col-span-2 import-title">Precio y costo</h3>
          <Field
            label="Costo del proveedor (USD)"
            hint="Sirve para calcular una sugerencia. Puedes guardarlo como costo interno más abajo."
            error={errors.cost}
          >
            <Input
              inputMode="decimal"
              className="tabular"
              placeholder="0.00"
              value={d.cost}
              onChange={(e) => set('cost', e.target.value)}
              data-testid="import-cost"
            />
          </Field>
          <Field
            label="Peso estimado (kg)"
            hint="Se usa para cotizar el envío internacional."
            error={tried ? errors.weight : null}
          >
            <Input
              inputMode="decimal"
              className="tabular"
              value={d.weight}
              onChange={(e) => set('weight', e.target.value)}
            />
          </Field>
          <div className="md:col-span-2">
            <SuggestedPrice
              loading={pricing.isPending || gap.isPending}
              configured={!!pricing.rule}
              hasGap={!!gap.current}
              hasCost={!!d.cost.trim() && !errors.cost}
              suggestion={suggestion}
              weight={num(d.weight)}
              current={num(d.price)}
              onUse={(v) => set('price', v)}
            />
          </div>
          <Field label="Nuestro precio de venta (USD)" error={tried ? errors.price : null}>
            <Input
              inputMode="decimal"
              className="tabular"
              placeholder="0.00"
              value={d.price}
              onChange={(e) => set('price', e.target.value)}
            />
          </Field>
          <Field
            label="Precio anterior (USD)"
            hint="Opcional. Solo si de verdad lo vendimos a ese precio."
            error={tried ? errors.compareAt : null}
          >
            <Input
              inputMode="decimal"
              className="tabular"
              value={d.compareAt}
              onChange={(e) => set('compareAt', e.target.value)}
            />
          </Field>

          {d.cost.trim() && !errors.cost && (
            <div className="md:col-span-2 import-choice">
              <label>
                <input type="checkbox" checked={d.saveCost} onChange={(e) => set('saveCost', e.target.checked)} />
                Guardar el costo en la ficha
              </label>
              <p>
                {d.saveCost
                  ? 'Se guardará el mismo costo interno para cada variante. Los clientes solo verán el precio de venta.'
                  : 'Si lo dejas desmarcado, el costo solo se usará para calcular una sugerencia.'}
              </p>
              {d.saveCost &&
                (autoAvailable ? (
                  <>
                    <label>
                      <input type="checkbox" checked={d.follow} onChange={(e) => set('follow', e.target.checked)} />
                      Actualizar el precio según el costo y las tasas
                    </label>
                    <p>
                      {d.follow
                        ? 'El precio se recalculará cuando cambien los costos o las tasas.'
                        : 'El precio de venta se mantendrá en modo manual.'}
                    </p>
                  </>
                ) : (
                  <p>
                    El precio será manual. Para activar los ajustes automáticos, todas las variantes deben tener el
                    precio sugerido con tasas vigentes.
                  </p>
                ))}
            </div>
          )}
        </div>
        <section className="import-block">
          <div className="import-bar">
            <h3>Variantes{d.variants.length ? ' (' + d.variants.length + ')' : ''}</h3>
            <Button size="sm" variant="ghost" icon={Plus} onClick={addVariant}>
              Agregar variante
            </Button>
          </div>
          <p className="text-[13px] text-ink-3">
            {d.variants.length
              ? 'Deja el precio vacío para usar el precio general. El SKU es el código de inventario de cada opción.'
              : 'Sin variantes se creará una única opción con el precio general.'}
          </p>
          {d.variants.map((v, i) => {
            const problem = tried ? problems[i] : null;
            const update = (k: keyof typeof v, value: string) =>
              set(
                'variants',
                d.variants.map((x, j) => (i === j ? { ...x, [k]: value } : x)),
              );
            return (
              <div className="import-variant" key={i}>
                <Field label={'Variante ' + (i + 1)} error={problem?.field === 'title' ? problem.message : null}>
                  <Input
                    aria-label={'Nombre de la variante ' + (i + 1)}
                    maxLength={80}
                    placeholder="Ej. Negro"
                    value={v.title}
                    onChange={(e) => update('title', e.target.value)}
                  />
                </Field>
                <Field label="Precio (USD)" error={problem?.field === 'price' ? problem.message : null}>
                  <Input
                    aria-label={'Precio de la variante ' + (i + 1)}
                    inputMode="decimal"
                    className="tabular"
                    placeholder={d.price || 'General'}
                    value={v.price}
                    onChange={(e) => update('price', e.target.value)}
                  />
                </Field>
                <Field label="SKU" error={problem?.field === 'sku' ? problem.message : null}>
                  <Input
                    aria-label={'SKU de la variante ' + (i + 1)}
                    placeholder="Opcional"
                    value={v.sku}
                    onChange={(e) => update('sku', e.target.value)}
                  />
                </Field>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  aria-label={'Quitar variante ' + (i + 1)}
                  onClick={() =>
                    set(
                      'variants',
                      d.variants.filter((_, j) => i !== j),
                    )
                  }
                >
                  Quitar
                </Button>
              </div>
            );
          })}
        </section>

        <section className="import-block">
          <div className="import-bar">
            <h3>Imágenes · {count}/8</h3>
            <label className="import-upload">
              <ImagePlus size={16} />
              {checking ? 'Comprobando…' : 'Subir imagen propia'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={checking}
                className="sr-only"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = '';
                  void addPhotos(files);
                }}
              />
            </label>
          </div>
          <p className="mb-3 text-[13px] text-ink-3">
            JPG, PNG o WebP de hasta 5 MB. Confirma los derechos de cada imagen que quieras incluir.
          </p>
          {uploadError && (
            <p role="alert" className="mb-2 text-sm text-danger">
              {uploadError}
            </p>
          )}
          {!d.images.length && !d.files.length ? (
            <p className="text-sm text-ink-3">Sin imágenes. Puedes crear el producto y agregarlas después.</p>
          ) : (
            <div className="import-photos">
              {d.images.map((img, i) => (
                <ImageTile
                  key={img.url}
                  invalid={tried && img.include && !img.rights}
                  index={i + 1}
                  src={img.url}
                  remote
                  include={img.include}
                  rights={img.rights}
                  onInclude={(v) => {
                    if (v && (checking || count >= 8)) {
                      setUploadError('Quita una imagen antes de incluir otra.');
                      return;
                    }
                    setUploadError('');
                    set(
                      'images',
                      d.images.map((x, j) => (j === i ? { ...x, include: v, rights: false } : x)),
                    );
                  }}
                  onRights={(v) =>
                    set(
                      'images',
                      d.images.map((x, j) => (j === i ? { ...x, rights: v } : x)),
                    )
                  }
                />
              ))}
              {d.files.map((f, i) => (
                <ImageTile
                  key={f.preview}
                  invalid={tried && !f.rights}
                  index={i + 1 + d.images.length}
                  src={f.preview}
                  include
                  rights={f.rights}
                  onInclude={() => {
                    URL.revokeObjectURL(f.preview);
                    previews.current.delete(f.preview);
                    setUploadError('');
                    set(
                      'files',
                      d.files.filter((_, j) => j !== i),
                    );
                  }}
                  onRights={(v) =>
                    set(
                      'files',
                      d.files.map((x, j) => (j === i ? { ...x, rights: v } : x)),
                    )
                  }
                />
              ))}
            </div>
          )}
          {tried && errors.rights ? (
            <p role="alert" tabIndex={-1} data-error="true" className="mt-2 text-[12.5px] font-medium text-danger">
              {errors.rights}
            </p>
          ) : null}
        </section>

        <div className="import-bottom">
          {locked ? (
            <Notice tone="warning" title="Borrador detenido">
              Copia los cambios que quieras conservar y vuelve al historial para comprobar el estado de la ficha.
            </Notice>
          ) : (
            <>
              <p className="text-[13px] text-ink-3">
                Revisa la tienda, el precio y las imágenes en el siguiente paso. La ficha quedará pendiente de
                moderación.
              </p>
              {tried && !valid && (
                <p role="alert" className="text-sm text-danger">
                  Revisa los campos marcados antes de continuar.
                </p>
              )}
            </>
          )}
          <Button variant="secondary" onClick={cancel}>
            {locked ? 'Volver al historial' : 'Cerrar'}
          </Button>
          {!locked && (
            <Button disabled={checking} onClick={next}>
              Crear producto en moderación
            </Button>
          )}
        </div>
      </Card>
      {review && store && category && (
        <ImportReview
          draft={{ ...d, follow: autoAvailable && d.follow }}
          store={store}
          category={category}
          label={catOptions.find((c) => c.id === category.id)?.label ?? category.name}
          snapshot={gap.current}
          rule={pricing.rule}
          back={() => setReview(false)}
          blocked={() => {
            setLocked(true);
            setReview(false);
          }}
          done={onCreated}
        />
      )}
    </div>
  );
}
function ImageTile({
  index,
  invalid,
  src,
  remote,
  include,
  rights,
  onInclude,
  onRights,
}: {
  index: number;
  invalid: boolean;
  src: string;
  remote?: boolean;
  include: boolean;
  rights: boolean;
  onInclude: (v: boolean) => void;
  onRights: (v: boolean) => void;
}) {
  return (
    <div
      className={`overflow-hidden rounded-[14px] border ${include ? 'border-line-strong' : 'border-line bg-sunken'}`}
    >
      <img
        src={src}
        alt={'Imagen ' + index}
        referrerPolicy="no-referrer"
        className="aspect-square w-full bg-sunken object-contain"
      />
      <div className="flex flex-col gap-1.5 p-2.5 text-[12.5px]">
        {include ? (
          <label className="flex items-start gap-2 font-medium text-ink">
            <input
              type="checkbox"
              aria-invalid={invalid || undefined}
              checked={rights}
              onChange={(e) => onRights(e.target.checked)}
              className="mt-0.5 accent-[var(--color-brand)]"
            />
            Confirmo derechos de uso
          </label>
        ) : null}
        <button
          type="button"
          className="self-start font-semibold text-ink-3 hover:text-danger"
          onClick={() => onInclude(!include)}
        >
          {remote ? (include ? 'No usar esta imagen' : 'Usar esta imagen') : 'Quitar'}
        </button>
      </div>
    </div>
  );
}

function SuggestedPrice({
  loading,
  configured,
  hasGap,
  hasCost,
  suggestion,
  weight,
  current,
  onUse,
}: {
  loading: boolean;
  configured: boolean;
  hasGap: boolean;
  hasCost: boolean;
  suggestion: PriceBreakdown | null;
  weight: string;
  current: string;
  onUse: (price: string) => void;
}) {
  if (loading) return null;
  if (!configured) {
    return (
      <p className="pb-2 text-[13px] text-ink-3" data-testid="import-suggestion">
        Para ver una sugerencia, revisa primero la regla de precio.{' '}
        <Link className="font-semibold text-brand" href="/admin/configuracion?tab=settings">
          Revisarla
        </Link>
      </p>
    );
  }
  if (!hasCost || !suggestion)
    return (
      <p className="pb-2 text-[13px] text-ink-3" data-testid="import-suggestion">
        Escribe el costo para ver el precio sugerido.
      </p>
    );
  const breakdown = (
    <p className="text-ink-3">
      costo {money(suggestion.cost_usd, 'USD')} + flete {money(suggestion.freight_usd, 'USD')} (
      {weight.replace('.', ',')} kg) + gastos {money(suggestion.logistics_usd, 'USD')} + margen{' '}
      {money(suggestion.margin_usd, 'USD')} = {money(suggestion.target_divisas_usd, 'USD')} en divisas
    </p>
  );
  if (!hasGap) {
    return (
      <div
        className="w-full rounded-[14px] bg-sunken px-4 py-2.5 text-[13px] text-ink-2"
        data-testid="import-suggestion"
      >
        <p>
          Debe dejar <span className="tabular font-bold text-ink">{money(suggestion.target_divisas_usd, 'USD')}</span>{' '}
          en divisas. Para calcular el precio a tasa BCV, actualiza la brecha en{' '}
          <Link className="font-semibold text-brand" href="/admin/tasas">
            Tasas
          </Link>
          .
        </p>
        {breakdown}
      </div>
    );
  }
  const using = Number(current) === Number(suggestion.price_usd);
  return (
    <div
      className="flex w-full flex-wrap items-center justify-between gap-3 rounded-[14px] bg-sunken px-4 py-2.5"
      data-testid="import-suggestion"
    >
      <div className="text-[13px] text-ink-2">
        <p>
          Precio sugerido{' '}
          <span className="tabular text-[15px] font-bold text-ink">{money(suggestion.price_usd, 'USD')}</span> a tasa
          BCV · con Zelle o USDT {money(suggestion.price_divisas_usd, 'USD')} (brecha {pct(suggestion.gap_pct)})
        </p>
        {breakdown}
      </div>
      {using ? (
        <Badge tone="success">En uso</Badge>
      ) : (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onUse(suggestion.price_usd)}
          data-testid="import-use-suggestion"
        >
          Usar
        </Button>
      )}
    </div>
  );
}
