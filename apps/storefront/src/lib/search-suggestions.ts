import type { ProductCard } from '@kora/api';

type Section = { name: string; slug: string };
export type Suggestion = { title: string; href: string; product?: boolean; category?: boolean };
export type Match = Pick<ProductCard, 'slug' | 'title'> & { code?: string; category?: Section };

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
  for (const product of products) {
    if (!product.title.trim() || !product.slug) continue;
    const href = product.code && /^[A-Za-z0-9_-]{21}[AQgw]$/.test(product.code)
      ? '/p/i/' + product.code : '/p/' + encodeURIComponent(product.slug);
    if (seen.has(href)) continue;
    seen.add(href);
    items.push({ title: product.title, href, product: true });
    if (items.length === 5) break;
  }
  return items;
}

export function canSuggest(term: string) {
  return term.length >= 2 && term.length <= 100 && !term.includes('@');
}
