import type { Availability, SearchSort } from '@kora/api';
import { priceRange } from '@kora/core/catalog-price-range';

export type CatalogParams = Record<string, string | string[] | undefined>;
export const paramText = (value?: string | string[]) => (typeof value === 'string' ? value.trim() : '');
const ordering: SearchSort[] = ['relevance', 'price_asc', 'price_desc', 'newest', 'popular'];
const badges: Availability[] = ['available', 'on_order', 'in_transit', 'reservable'];
const keys = ['q', 'category', 'collection', 'availability', 'sort', 'min', 'max'] as const;

/** Only navigate with public catalog parameters. A query cannot replace the path's store, carry an account token or supply a title. */
export function storeParams(p: CatalogParams) {
  const result: Record<string, string> = { slug: paramText(p.slug) };
  for (const key of keys) {
    const input = p[key];
    if (Array.isArray(input)) return { ...result, invalidFilter: '1' };
    const value = paramText(input);
    if (value) result[key] = value;
  }
  return result;
}
export function catalogParams(p: CatalogParams) {
  const price = priceRange(p.min, p.max);
  const sort = paramText(p.sort);
  const available = paramText(p.availability);
  const status = badges.find((v) => v === available);
  const category = paramText(p.category);
  const collection = paramText(p.collection);
  const invalid = keys.some((key) => Array.isArray(p[key])) || p.invalidFilter === '1';
  const unsupported = !!(available && !status) || !!(sort && !ordering.some((v) => v === sort));
  return {
    issue: price.issue ?? (invalid || unsupported ? 'El enlace contiene filtros que no se pueden aplicar.' : null),
    initial: {
      query: paramText(p.q),
      category: category || null,
      collection: collection || null,
      availability: status ? [status] : [],
      sort: ordering.find((v) => v === sort) ?? ('relevance' as const),
      minPrice: price.minimum ?? null,
      maxPrice: price.maximum ?? null,
    },
  };
}
export const priceText = (v: number | null) =>
  v == null ? '' : (Number.isInteger(v) ? String(v) : v.toFixed(2)).replace('.', ',');
export function rangeLabel(min: number | null, max: number | null) {
  if (min == null) return max == null ? 'Cualquier precio' : 'Hasta ' + priceText(max) + ' USD';
  if (max == null) return 'Desde ' + priceText(min) + ' USD';
  return (min === max ? priceText(min) : priceText(min) + ' a ' + priceText(max)) + ' USD';
}
