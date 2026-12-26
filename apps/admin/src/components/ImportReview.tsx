'use client';
import type { PricingSnapshot } from '@kora/api';
import { AVAILABILITY, type CostRule } from '@kora/core';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { sameConfig } from '@/lib/config-records';
import { money } from '@/lib/format';
import { type Draft, type ImportRow, importNumber as num, importLink } from '@/lib/import-review';
import { apiPost, db, run } from '@/lib/kora';
import { type BoundPanel, usePanelDecision } from '@/lib/panel-decision';
import { inForce } from '@/lib/pricing';
import { Button, Dialog, Notice } from './ui';

export type Creation = {
  productId: string;
  title: string;
  storeId: string;
  cost: 'none' | 'saved' | 'check' | 'recovered';
};
type Store = { id: string; name: string; status: string; kind: string };
type Category = {
  id: string;
  name: string;
  parent_id: string | null;
  risk_level: string;
  requires_review: boolean;
  active: boolean;
};
type Check = {
  d: Draft;
  store: Store;
  category: Category;
  label: string;
  rule: CostRule | null;
  snapshot: PricingSnapshot | null;
  actor: string;
};
function readImport({ client }: BoundPanel, id: string) {
  return run<Pick<ImportRow, 'id' | 'url' | 'provider' | 'status' | 'product_id'> | null>(
    db('url_imports', client).select('id,url,provider,status,product_id').eq('id', id).maybeSingle(),
  );
}

async function ready(bound: BoundPanel, { d, store, category, snapshot, rule }: Check) {
  if (
    !importLink(d.url) ||
    d.sourceStatus === 'published' ||
    d.sourceStatus === 'pending' ||
    !category.active ||
    store.status !== 'active'
  )
    return false;
  const [record, current, cat] = await Promise.all([
    readImport(bound, d.importId),
    run<Store | null>(db('stores', bound.client).select('id,name,status,kind').eq('id', d.storeId).maybeSingle()),
    run<Category | null>(
      db('categories', bound.client)
        .select('id,name,parent_id,risk_level,requires_review,active')
        .eq('id', d.categoryId)
        .maybeSingle(),
    ),
  ]);
  if (
    !record ||
    record.id !== d.importId ||
    record.url !== d.url ||
    record.provider !== d.provider ||
    record.status !== d.sourceStatus ||
    record.product_id
  )
    return false;
  if (
    !current ||
    current.id !== store.id ||
    current.kind !== store.kind ||
    current.status !== store.status ||
    current.name !== store.name
  )
    return false;
  if (
    !cat ||
    cat.id !== category.id ||
    cat.name !== category.name ||
    !cat.active ||
    cat.parent_id !== category.parent_id ||
    cat.risk_level !== category.risk_level ||
    cat.requires_review !== category.requires_review
  )
    return false;
  if (d.follow) {
    if (!d.saveCost || !rule || !snapshot) return false;
    const [quotes, config] = await Promise.all([
      bound.api.admin.pricingSnapshots(8),
      run<{ value: unknown } | null>(
        db('app_settings', bound.client).select('value').eq('key', 'pricing.import').maybeSingle(),
      ),
    ]);
    if (!sameConfig(quotes.find(inForce), snapshot) || !sameConfig(config?.value, rule)) return false;
  }
  return true;
}

async function create(bound: BoundPanel, { d, actor, rule, snapshot }: Check): Promise<Creation | { upload: number }> {
  const { client } = bound;
  const included = d.images.filter((i) => i.include);
  const result = (productId: string, cost: Creation['cost']): Creation => ({
    productId,
    cost,
    storeId: d.storeId,
    title: d.title.trim(),
  });
  const uploaded: { path: string; alt: string; rightsConfirmed: true }[] = [];
  for (const [n, f] of d.files.entries()) {
    await bound.assertCurrent();
    const ext = f.file.type === 'image/png' ? 'png' : f.file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${d.storeId}/imports/${d.importId}/propia-${crypto.randomUUID()}-${n}.${ext}`;
    const { error } = await client.storage
      .from('catalog')
      .upload(path, await f.file.arrayBuffer(), { contentType: f.file.type, upsert: false });
    if (error) return { upload: n + 1 } as const;
    uploaded.push({ path, alt: d.title.trim(), rightsConfirmed: true });
  }
  await bound.assertCurrent();
  let productId: string;
  try {
    const published = await apiPost<{ productId: string }>(
      '/api/import/publish',
      {
        importId: d.importId,
        product: {
          store_id: d.storeId,
          category_id: d.categoryId,
          title: d.title.trim(),
          subtitle: d.subtitle.trim(),
          description: d.description.trim(),
          base_price_usd: num(d.price),
          compare_at_usd: d.compareAt.trim() ? num(d.compareAt) : '',
          availability: d.availability,
          weight_kg: num(d.weight),
        },
        variants: d.variants.map((v) => ({
          title: v.title.trim(),
          sku: v.sku.trim(),
          price_usd: v.price.trim() ? num(v.price) : num(d.price),
        })),
        images: [...included.map((i) => ({ url: i.url, alt: d.title.trim(), rightsConfirmed: i.rights })), ...uploaded],
      },
      actor,
    );

    if (!published?.productId) throw new Error('Sin confirmación');
    productId = published.productId;
  } catch (error) {
    await bound.assertCurrent();
    const latest = await readImport(bound, d.importId);
    if (latest?.status === 'published' && latest.product_id) {
      const product = await run<{ store_id: string } | null>(
        db('products', client).select('store_id').eq('id', latest.product_id).maybeSingle(),
      );
      if (product?.store_id === d.storeId) return result(latest.product_id, 'recovered');
    }
    throw error;
  }
  if (!d.saveCost) return result(productId, 'none');
  // The product exists already. Any subsequent failure must point to its editor.
  try {
    const variants = await run<{ id: string }[]>(
      db('product_variants', client).select('id').eq('product_id', productId),
    );
    if (variants.length !== Math.max(1, d.variants.length)) return result(productId, 'check');
    if (d.follow) {
      const [quotes, config] = await Promise.all([
        bound.api.admin.pricingSnapshots(8),
        run<{ value: unknown } | null>(
          db('app_settings', client).select('value').eq('key', 'pricing.import').maybeSingle(),
        ),
      ]);
      if (!sameConfig(quotes.find(inForce), snapshot) || !sameConfig(config?.value, rule))
        return result(productId, 'check');
    }
    await bound.assertCurrent();
    await bound.api.seller.setProductCosts(
      productId,
      { source: d.provider === 'amazon' ? 'amazon' : 'proveedor', source_url: d.url, auto_price: d.follow },
      variants.map((v) => ({ variant_id: v.id, cost_usd: Number(num(d.cost)) })),
    );
    return result(productId, 'saved');
  } catch {
    return result(productId, 'check');
  }
}
export function ImportReview({
  draft,
  store,
  category,
  label,
  rule,
  snapshot,
  back,
  blocked,
  done,
}: Omit<Check, 'actor' | 'd'> & {
  draft: Draft;
  back: () => void;
  blocked: () => void;
  done: (value: Creation) => void;
}) {
  const { userId } = useAuth();
  const [check] = useState<Check>(() => ({ d: draft, store, category, label, rule, snapshot, actor: userId ?? '' }));
  const { d } = check;
  const [upload, setUpload] = useState(0);
  const decision = usePanelDecision({
    enabled: !!check.actor,
    verify: (bound) => ready(bound, check),
    submit: (bound) => create(bound, check),
    complete: (result) => ('upload' in result ? setUpload(result.upload) : done(result)),
    invalidate: [
      'url-imports',
      'import-products',
      'admin-products',
      'seller-products',
      'admin-dashboard',
      'stores-index',
      'categories-index',
      'pricing-snapshots',
      'app-settings',
    ],
    staleMessage:
      'La importación, la tienda, la categoría o las condiciones del precio cambiaron. No se envió la ficha. Revisa el historial antes de continuar.',
  });
  const exit = decision.issue ? blocked : back;
  const photos = d.images.filter((i) => i.include).length + d.files.length;
  return (
    <Dialog
      open
      title="Revisar importación"
      onClose={exit}
      busy={decision.pending}
      footer={
        <>
          <Button variant="secondary" disabled={decision.pending} onClick={exit}>
            {decision.issue ? 'Entendido' : 'Volver'}
          </Button>
          {!decision.issue && !upload && (
            <Button onClick={decision.confirm} loading={decision.pending}>
              Enviar a moderación
            </Button>
          )}
        </>
      }
    >
      <div className="import-review">
        {decision.issue && (
          <div role="alert">
            <Notice tone="danger">{decision.issue}</Notice>
          </div>
        )}
        {!!upload && (
          <div role="alert">
            <Notice tone="danger">
              No se pudo subir la foto {upload}. Aún no se ha enviado la ficha. Revisa la imagen y vuelve a intentarlo.
            </Notice>
          </div>
        )}
        <h3 className="text-base font-bold text-ink">{d.title.trim()}</h3>
        <p>
          {check.store.name} · {check.label}
        </p>
        <dl>
          {[
            ['Venta', money(num(d.price), 'USD')],
            ...(d.compareAt.trim() ? [['Precio anterior', money(num(d.compareAt), 'USD')]] : []),
            ['Disponibilidad', AVAILABILITY[d.availability].label],
            ['Peso', num(d.weight).replace('.', ',') + ' kg'],
            ['Imágenes', photos ? photos + ' con permiso' : 'Sin imágenes'],
            ['Costo interno', d.saveCost ? money(num(d.cost), 'USD') + ' por unidad' : 'Sin guardar'],
            ['Precio', d.follow ? 'Automático según costo y tasas' : 'Manual'],
          ].map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {d.variants.length > 0 && (
          <>
            <strong>Variantes ({d.variants.length})</strong>
            <dl>
              {d.variants.map((v, index) => (
                <div key={index}>
                  <dt>
                    {v.title.trim()}
                    {v.sku.trim() && <small className="block">{v.sku.trim()}</small>}
                  </dt>
                  <dd>{money(num(v.price.trim() || d.price), 'USD')}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <p>La ficha quedará pendiente de revisión. Los clientes podrán verla cuando la publiques.</p>
      </div>
    </Dialog>
  );
}
