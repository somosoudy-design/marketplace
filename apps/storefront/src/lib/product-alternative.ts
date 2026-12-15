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
