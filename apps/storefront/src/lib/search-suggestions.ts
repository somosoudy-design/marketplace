import type { ProductCard } from '@kora/api';

export type Suggestion = { title: string; href: string; product?: boolean };
export type Match = Pick<ProductCard, 'slug' | 'title'> & { code?: string };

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
  const seen = new Set<string>();
  for (const product of products) {
    if (!product.title.trim() || !product.slug) continue;
    const href = product.code && /^[A-Za-z0-9_-]{21}[AQgw]$/.test(product.code)
      ? '/p/i/' + product.code : '/p/' + encodeURIComponent(product.slug);
    if (seen.has(href)) continue;
    seen.add(href);
    items.push({ title: product.title, href, product: true });
    if (seen.size === 4) break;
  }
  return items;
}

export function canSuggest(term: string) {
  return term.length >= 2 && term.length <= 100 && !term.includes('@');
}
