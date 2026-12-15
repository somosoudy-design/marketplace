import type { ProductCard, Category } from '@kora/api';
import { publicStorePath } from '@kora/core/store-link';
import { productSharePath, requestedProductVariant } from './product-link';

export const siteOrigin = 'https://mayami.app';
export const categoryPath = (slug: string) => '/buscar?category=' + encodeURIComponent(slug);

export function indexableProduct(p: Pick<ProductCard, 'is_demo' | 'moderation_status' | 'store_status'>) {
  return !p.is_demo && p.moderation_status === 'published' && p.store_status === 'active';
}

// Do not permanently cache an ambiguous store slug or discard a malformed selection.
export function canonicalLegacyPath(p: ProductCard, matches: { id: string }[], query: Record<string, string | string[] | undefined>) {
  if (!indexableProduct(p) || matches.length !== 1 || matches[0]?.id !== p.id) return null;
  if (Object.keys(query).some(key => key !== 'variant' && key !== 'v')) return null;
  if (Array.isArray(query.variant) || Array.isArray(query.v) || (query.variant != null && query.v != null)) return null;
  const variant = requestedProductVariant(query.variant, query.v);
  const href = productSharePath(p.slug, variant, p.id);
  if (!href.startsWith('/p/i/') || (variant !== undefined && !href.includes('?v='))) return null;
  return href;
}

// search_products includes the direct children of the requested category.
export function populatedCategories(ids: Iterable<string>, categories: Pick<Category, 'id' | 'parent_id'>[]) {
  const direct = new Set(ids);
  const result = new Set(direct);
  for (const c of categories) if (direct.has(c.id) && c.parent_id) result.add(c.parent_id);
  return result;
}

type IndexItem = Pick<ProductCard, 'id' | 'slug' | 'category_id' | 'store_id' | 'store_slug'
  | 'is_demo' | 'moderation_status' | 'store_status'>;
type MapCategory = Pick<Category, 'id' | 'slug' | 'parent_id'>;
type PageReader = (args: { limit: number; offset: number; sort: 'newest' }) => Promise<IndexItem[]>;

// Search returns at most 60 rows. Leave headroom for the Worker subrequest budget
// and never replace a complete map with a successful but truncated response.
export async function sitemapPaths(read: PageReader, categories: MapCategory[]) {
  const paths = new Set(['/', '/buscar', '/contacto', '/devoluciones', '/privacidad', '/terminos']);
  const populated = new Set<string>();
  const productPaths = new Set<string>();
  const stores = new Set<string>();
  const limit = 60;
  for (let page = 0; page < 40; page++) {
    const rows = await read({ sort: 'newest', limit, offset: page * limit });
    if (!Array.isArray(rows)) throw new Error('Missing public catalogue');
    for (const p of rows) {
      if (!indexableProduct(p)) continue;
      productPaths.add(productSharePath(p.slug, undefined, p.id));
      if (p.store_slug) stores.add(publicStorePath({ id: p.store_id, slug: p.store_slug }));
      populated.add(p.category_id);
    }
    if (rows.length === limit) continue;
    const visible = populatedCategories(populated, categories);
    for (const c of categories) {
      if (c.slug && visible.has(c.id)) paths.add(categoryPath(c.slug));
    }
    return [...paths, ...Array.from(stores).sort(), ...Array.from(productPaths).sort()];
  }
  throw new Error('Public catalogue needs a split sitemap');
}

export function sitemapXml(paths: string[]) {
  const entries = paths.map(path => {
    const url = new URL(path, siteOrigin);
    if (url.origin !== siteOrigin) throw new Error('Unexpected sitemap origin');
    return '<url><loc>' + url.href.replaceAll('&', '&amp;').replaceAll("'", '&apos;') + '</loc></url>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.join('\n') + '\n</urlset>\n';
}

export async function sitemapResponse(read: PageReader, categories: () => Promise<MapCategory[]>) {
  try {
    const paths = await sitemapPaths(read, await categories());
    return new Response(sitemapXml(paths), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-if-error=86400',
      },
    });
  } catch {
    return new Response('Catálogo temporalmente no disponible', {
      status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '300' },
    });
  }
}
