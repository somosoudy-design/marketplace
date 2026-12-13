import type { ProductCard } from '@kora/api';

export type Suggestion = { title: string; href: string; product?: boolean };

const shortcuts: Suggestion[] = [
  { title: 'Novedades', href: '/buscar?sort=newest' },
  { title: 'Solo disponibles', href: '/buscar?availability=available' },
  { title: 'Mis favoritos', href: '/favoritos' },
];

export function suggestionItems(query: string, products: Pick<ProductCard, 'slug' | 'title'>[]): Suggestion[] {
  const term = query.trim();
  if (!term) return shortcuts;
  const items: Suggestion[] = [{ title: 'Buscar “' + term + '”', href: '/buscar?q=' + encodeURIComponent(term) }];
  const seen = new Set<string>();
  for (const product of products) {
    if (!product.title.trim() || !product.slug || seen.has(product.slug)) continue;
    seen.add(product.slug);
    items.push({ title: product.title, href: '/p/' + encodeURIComponent(product.slug), product: true });
    if (seen.size === 4) break;
  }
  return items;
}

export function canSuggest(term: string) {
  return term.length >= 2 && term.length <= 100 && !term.includes('@');
}
