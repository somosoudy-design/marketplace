import type { ProductCard } from '@kora/api';
import { catalogTerms } from '@kora/core/catalog-terms';

export { catalogTerms };

type Section = { name: string; slug: string };
type Preview = { seller?: string; mode?: Exclude<ProductCard['availability'], 'available'> };
export type Suggestion = Preview & { title: string; href: string; product?: boolean; category?: boolean };
export type Match = Preview & Pick<ProductCard, 'slug' | 'title'> & { code?: string; category?: Section };

const normalized = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function suggestedCategory(term: string, name?: string | null, slug?: string | null): Section | undefined {
  if (!name?.trim() || !slug || !/^[a-z0-9-]+$/.test(slug)) return undefined;
  const prefix = normalized(term);
  if (prefix.length >= 2 && normalized(name).startsWith(prefix)) return { name: name.trim(), slug };
}

const shortcuts: Suggestion[] = [
  { title: 'Ver todo el catálogo', href: '/buscar' },
  { title: 'Novedades', href: '/buscar?sort=newest' },
  { title: 'Solo disponibles', href: '/buscar?availability=available' },
  { title: 'Mis favoritos', href: '/favoritos' },
];

export function suggestionItems(query: string, products: Match[]): Suggestion[] {
  const term = query.trim();
  if (!term) return shortcuts;
  const items: Suggestion[] = [{ title: 'Buscar “' + term + '”', href: '/buscar?q=' + encodeURIComponent(term) }];
  const category = products.find(product => product.category)?.category;
  if (category && suggestedCategory(term, category.name, category.slug)) {
    items.push({ title: 'Ver categoría ' + category.name, href: '/buscar?category=' + encodeURIComponent(category.slug), category: true });
  }
  const seen = new Set<string>();
  // Keep relevance order within each group. An unavailable twin should not hide a buyable one.
  const blocked = (p: Match) => Number(p.mode === 'sold_out' || p.mode === 'unavailable');
  for (const product of [...products].sort((a, b) => blocked(a) - blocked(b))) {
    if (!product.title.trim() || !product.slug) continue;
    const href = product.code && /^[A-Za-z0-9_-]{21}[AQgw]$/.test(product.code)
      ? '/p/i/' + product.code : '/p/' + encodeURIComponent(product.slug);
    if (seen.has(href)) continue;
    seen.add(href);
    items.push({ title: product.title, href, product: true, seller: product.seller, mode: product.mode });
    if (items.length === 5) break;
  }
  return items;
}

export function canSuggest(term: string) {
  return term.length >= 2 && term.length <= 100 && !term.includes('@');
}

/** Split only on literal search terms, preserving the seller's spelling, accents and punctuation.
 * The input never becomes a regular expression or HTML. */
export function highlightedParts(title: string, query: string) {
  const tokens = normalized(catalogTerms(query)).split(/\s+/).filter(t => t.length >= 2);
  return title.split(/([\p{L}\p{M}\p{N}]+(?:[\p{Pd}−_/][\p{L}\p{M}\p{N}]+)*)/u).filter(Boolean).map(text => {
    const words = normalized(catalogTerms(text)).split(/\s+/);
    return { text, match: words.some(word => tokens.some(token => word.startsWith(token))) };
  });
}

/** A damaged preview row must not throw inside the header, which surrounds every route.
 * Keep the full search action even when none of the suggested products are usable. */
export function previewRows(payload: unknown): Match[] {
  if (!Array.isArray(payload)) throw new Error('suggestions');
  const validText = (value: unknown, limit: number): value is string => {
    if (typeof value !== 'string' || !value.trim() || value.length > limit) return false;
    try { encodeURIComponent(value); return true; } catch { return false; }
  };
  const rows: Match[] = [];
  for (const item of payload.slice(0, 6)) {
    if (!item || typeof item !== 'object' || !validText(item.slug, 256) || !validText(item.title, 400)) continue;
    if (item.slug.trim() === '.' || item.slug.trim() === '..') continue;
    const row: Match = { title: item.title.trim(), slug: item.slug.trim() };
    if (validText(item.seller, 180)) row.seller = item.seller.trim();
    if (validText(item.code, 22) && /^[A-Za-z0-9_-]{21}[AQgw]$/.test(item.code)) row.code = item.code;
    if (['on_order', 'in_transit', 'reservable', 'sold_out', 'unavailable'].includes(item.mode)) row.mode = item.mode;
    if (validText(item.category?.name, 120) && validText(item.category?.slug, 140)) {
      row.category = { name: item.category.name.trim(), slug: item.category.slug };
    }
    rows.push(row);
  }
  if (payload.length && !rows.length) throw new Error('suggestions');
  return rows;
}
