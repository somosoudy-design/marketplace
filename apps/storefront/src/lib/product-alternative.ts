import type { CatalogMetadata, ProductCard, ProductDetail } from '@kora/api';
import { resolveProductSelection } from '@kora/core';
import { reviewedSelectionInput } from './catalog-selection';
import { productSharePath } from './product-link';
import { categoryPath, indexableProduct } from './site-index';

export function needsAlternative(p: ProductDetail) {
  if (!indexableProduct(p)) return false;
  if (p.availability === 'sold_out' || p.availability === 'unavailable') return true;
  const active = p.catalog_metadata?.variants.filter(v => v.active);
  return !!active?.length && active.every(v => v.stock != null && v.stock <= 0);
}

const identity = (title: string) => title.trim().normalize('NFC').replace(/\s+/g, ' ').toLowerCase();

export function matchingOffers(p: ProductDetail, rows: ProductCard[]) {
  return rows.filter(row => row.id !== p.id && row.store_id === p.store_id && indexableProduct(row)
    && row.category_id === p.category_id && identity(row.title) === identity(p.title)
    && (row.availability === 'available' || row.availability === 'on_order'));
}

/** A separate, reviewed listing must be opened deliberately. Never change the
 * current SKU, convert the basket or represent a different offer as in stock here. */
export function alternativeLink(p: ProductDetail, matches: ProductCard[], metadata: Record<string, CatalogMetadata>) {
  if (!needsAlternative(p)) return undefined;
  for (const row of matchingOffers(p, matches)) {
    const info = metadata[row.id];
    if (!info || info.product_id !== row.id || (info.condition ?? null) !== (p.catalog_metadata?.condition ?? null)) continue;
    const choice = resolveProductSelection(reviewedSelectionInput(row, info));
    if (!choice.canBuy) continue;
    return {
      href: productSharePath(row.slug, undefined, row.id),
      label: row.availability === 'on_order' ? 'Ver opción por encargo' : 'Ver opción disponible',
    };
  }
  return p.category_slug && p.category_name
    ? { href: categoryPath(p.category_slug), label: 'Ver más de ' + p.category_name }
    : { href: '/buscar', label: 'Ver más productos' };
}

const generic = new Set(['para', 'por', 'con', 'sin', 'del', 'los', 'las', 'una', 'uno', 'hasta',
  'tipo', 'pack', 'set', 'doble', 'unidades', 'nuevo', 'nueva', 'original', 'modelo', 'tono', 'color',
  'negro', 'negra', 'blanco', 'blanca', 'gris', 'azul', 'rosa', 'dorado', 'plateado', 'mini', 'pro',
  'premium', 'mah', 'mas', 'the', 'and', 'compatible']);

function keywords(title: string) {
  const parts = title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  return new Set(parts.filter(part => part === '3d' ||
    (part.length >= 3 && !generic.has(part) && !/^\d+(?:gb|mb|ml|w|mah|mm|cm|kg|hz|m)?$/.test(part))));
}

/** Rank only the existing public category suggestions, before the single metadata
 * request. Prefer a small set of matches over filling a row with unrelated items. */
export function recommendationCandidates(p: ProductDetail) {
  if (!indexableProduct(p) || !p.category_id) return [];
  const terms = keywords(p.title);
  const title = identity(p.title);
  const suggestions = p.related.filter(row =>
    indexableProduct(row) && row.id !== p.id && row.category_id === p.category_id &&
    (row.availability === 'available' || row.availability === 'on_order') &&
    row.title.trim() && identity(row.title) !== title
  ).map(row => {
    let score = 0;
    for (const word of keywords(row.title)) if (terms.has(word)) score++;
    return { row, score, sameStore: row.store_id === p.store_id };
  });
  const sharedTerms = suggestions.some(item => item.score > 0);
  const fromStore = suggestions.some(item => item.sameStore);
  return suggestions.filter(item => sharedTerms ? item.score > 0 : !fromStore || item.sameStore)
    .sort((a, b) => b.score - a.score || Number(b.sameStore) - Number(a.sameStore))
    .slice(0, 6).map(item => item.row);
}

export function buyableRecommendations(rows: ProductCard[], metadata: Record<string, CatalogMetadata>) {
  const seen = new Set<string>();
  return rows.filter(row => {
    const info = metadata[row.id];
    const title = identity(row.title);
    if (seen.has(title) || info?.product_id !== row.id || !info.variants?.length ||
      !resolveProductSelection(reviewedSelectionInput(row, info)).canBuy) return false;
    seen.add(title);
    return true;
  });
}
