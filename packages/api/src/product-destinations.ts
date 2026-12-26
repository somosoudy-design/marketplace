import type { KoraClient } from './client';
import type { ProductCard } from './types';

export type LegacyOffer = Pick<
  ProductCard,
  'id' | 'slug' | 'title' | 'store_name' | 'store_id' | 'store_kind' | 'store_slug' | 'image_path' | 'is_demo'
> & { store_status: 'active'; moderation_status: 'published' };
export const choiceSize = 24;
export const choicePage = (page: unknown) =>
  typeof page === 'string' && /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1;

export async function publicOffersBySlug(client: KoraClient, slug: string, page = 1) {
  if (!slug.trim() || slug.length > 512 || !Number.isInteger(page) || page < 1 || page > 9999) return [];
  const start = (page - 1) * choiceSize;
  const { data, error } = await client
    .from('product_cards')
    .select('id,slug,title,store_name,store_id,store_kind,store_slug,store_status,moderation_status,image_path,is_demo')
    .eq('slug', slug)
    .eq('moderation_status', 'published')
    .eq('store_status', 'active')
    .order('store_name')
    .order('id')
    .range(start, start + choiceSize);
  if (error) throw error;
  if (!data) throw new Error('No se recibieron los resultados.');
  const offers = data.filter((p): p is LegacyOffer =>
    Boolean(
      p.id &&
      p.store_id &&
      p.slug === slug &&
      p.store_name &&
      p.store_slug &&
      p.store_kind &&
      typeof p.is_demo === 'boolean' &&
      p.title &&
      p.store_status === 'active' &&
      p.moderation_status === 'published',
    ),
  );
  if (offers.length !== data.length) throw new Error('Los resultados están incompletos.');
  return offers;
}

/** An exact variant on an old link may identify one of several listings with that name.
 * Resolve only against that public list and never substitute the first result on a miss. */
export async function offerWithVariant(client: KoraClient, matches: LegacyOffer[], option: string | undefined) {
  if (!option || matches.length === 0 || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(option)) return null;
  const { data, error } = await client
    .from('product_variants')
    .select('id,product_id')
    .eq('id', option)
    .in(
      'product_id',
      matches.map((m) => m.id),
    )
    .limit(1);
  if (error) throw error;
  const item = data?.[0];
  return item?.id === option ? (matches.find((m) => m.id === item.product_id) ?? null) : null;
}
