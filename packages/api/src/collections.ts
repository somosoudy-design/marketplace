import { presentAvailability } from '@kora/core';
import type { KoraClient } from './client';
import type { CollectionBlock, ProductCard, SearchParams } from './types';

export type PublicCollection = Pick<CollectionBlock, 'id' | 'slug' | 'title' | 'subtitle'> & { ends_at: string | null };
type Scheduled = PublicCollection & { active: boolean; starts_at: string | null };

/** The service applies its own visibility policies. Recheck schedule for staff who can read hidden rows. */
export function duringPublication(row: Pick<Scheduled, 'active' | 'starts_at' | 'ends_at'>, now = Date.now()) {
  return (
    row.active === true &&
    (row.starts_at === null || Date.parse(row.starts_at) <= now) &&
    (row.ends_at === null || Date.parse(row.ends_at) > now)
  );
}

export async function readCollection(client: KoraClient, slug: string): Promise<PublicCollection | null> {
  if (!slug.trim() || slug.length > 200 || /[\u0000-\u001f]/.test(slug)) return null;
  const { data, error } = await client
    .from('collections')
    .select('id,slug,title,subtitle,active,starts_at,ends_at')
    .eq('slug', slug)
    .eq('active', true)
    .limit(1);
  if (error) throw error;
  const row = data?.[0];
  if (!row || row.slug !== slug || !row.title.trim() || !duringPublication(row)) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title.trim(),
    subtitle: row.subtitle?.trim() || null,
    ends_at: row.ends_at,
  };
}

export function editorialOrder(p: SearchParams) {
  return (
    !!p.collection &&
    !p.query?.trim() &&
    !p.category &&
    !p.store &&
    !p.availability?.length &&
    p.minPrice == null &&
    p.maxPrice == null &&
    (!p.sort || p.sort === 'relevance')
  );
}

export const publicCard = (p: ProductCard) =>
  p.moderation_status === 'published' && p.store_status === 'active' && p.is_demo === false;
export const canFeature = (p: ProductCard) =>
  publicCard(p) &&
  Number.isFinite(p.price_usd) &&
  p.price_usd > 0 &&
  presentAvailability(p.availability)?.purchasable === true &&
  !(p.availability === 'available' && p.stock_total !== null && !(p.stock_total > 0));

/** home_feed already validates dates. Avoid promoting samples, empty blocks and exhausted stock. */
export function collectionHighlights(blocks: readonly CollectionBlock[]) {
  const seen = new Set<string>();
  return blocks.flatMap((b) => {
    if (!b.slug?.trim() || !b.title?.trim() || seen.has(b.slug)) return [];
    const items = b.products.filter(canFeature);
    if (!items.length) return [];
    seen.add(b.slug);
    return [{ ...b, title: b.title.trim(), subtitle: b.subtitle?.trim() || null, products: items }];
  });
}

/** Filter membership before pagination. Keep prices and choices on the regular card and metadata paths. */
export async function orderedCollection(
  client: KoraClient,
  params: SearchParams,
  cardsByIds: (ids: string[]) => Promise<ProductCard[]>,
) {
  if (!editorialOrder(params)) throw new Error('La consulta necesita los filtros de búsqueda.');
  const from = Math.max(0, Math.floor(params.offset ?? 0));
  const limit = Math.min(100, Math.max(1, Math.floor(params.limit ?? 24)));
  const { data, error } = await client
    .from('collection_products')
    .select(
      'product_id,collections!inner(slug,active,starts_at,ends_at),products!inner(moderation_status,is_demo,stores!inner(status))',
    )
    .eq('collections.slug', params.collection!)
    .eq('collections.active', true)
    .eq('products.moderation_status', 'published')
    .eq('products.is_demo', false)
    .eq('products.stores.status', 'active')
    .order('sort')
    .order('product_id')
    .range(from, from + limit - 1);
  if (error) throw error;
  const now = Date.now();
  const ids = [
    ...new Set(
      (data ?? [])
        .filter((row) => row.collections?.slug === params.collection && duringPublication(row.collections, now))
        .map((row) => row.product_id),
    ),
  ];
  if (!ids.length) return [];
  const items = new Map((await cardsByIds(ids)).filter(publicCard).map((p) => [p.id, p]));
  return ids.flatMap((id) => items.get(id) ?? []);
}
