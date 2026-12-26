import type { ProductCard } from '@kora/api';

type Section = { name: string; slug: string };
type Preview = { seller?: string; mode?: Exclude<ProductCard['availability'], 'available'> };
export type Suggestion = Preview & { title: string; href: string; product?: boolean; category?: boolean };
export type Match = Preview & Pick<ProductCard, 'slug' | 'title'> & { code?: string; category?: Section };

/** The search RPC accepts alphanumeric tokens. Keep the original text in history and the field. */
export function catalogTerms(input: string) {
  const query = input.trim().normalize('NFC');
  if (query.includes('@')) return query;
  return query.replace(/[\p{Pd}−_/]+/gu, ' ').replace(/\s+/g, ' ').trim() || query;
}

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
