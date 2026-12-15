import type { CatalogMetadata, ProductDetail } from '@kora/api';
import type { ProductSelectionInput, SelectionImage } from '@kora/core';

/** Build one coherent selection solely from the explicit metadata response. */
export function reviewedSelectionInput(product: Pick<ProductDetail, 'availability'> & Partial<Pick<ProductDetail, 'max_per_order' | 'images'>>, metadata: CatalogMetadata): ProductSelectionInput {
  const images = new Map<string, SelectionImage>();
  for (const image of product.images ?? []) if (image.id) images.set(image.id, image);
  for (const variant of metadata.variants) for (const image of variant.images) images.set(image.id, image);
  return {
    availability: product.availability,
    // Cards use this only to select their preview. Their quantity/purchase is decided in the detail/checkout.
    max_per_order: product.max_per_order ?? 1,
    condition: metadata.condition,
    variants: metadata.variants.map(v => ({ ...v, id: v.variant_id })),
    images: [...(product.images ?? []).filter(image => !image.id), ...images.values()],
    variant_image_links: metadata.variants.flatMap(v => v.images.map(image => ({ variant_id: v.variant_id, image_id: image.id, sort: image.sort }))),
  };
}

/** A crossed-out price belongs to this exact offer. A listing-wide comparison
 * can only describe the single option, when the published current price agrees.
 * This value is for display only and never participates in cart totals. */
export function previousPrice(
  product: Pick<ProductDetail, 'id' | 'price_usd' | 'compare_at_usd' | 'is_demo'>,
  metadata: CatalogMetadata,
  selectedId: string | undefined,
  usd: number | null,
): number | null {
  if (product.is_demo || product.id !== metadata.product_id || !selectedId ||
    usd == null || !Number.isFinite(usd) || usd <= 0) return null;
  const option = metadata.variants.find(v => v.variant_id === selectedId);
  if (!option?.active || option.price_usd !== usd) return null;
  const specific = 'compare_at_usd' in option ? option.compare_at_usd : null;
  const previous = specific ?? (metadata.variants.length === 1 && product.price_usd === usd
    ? product.compare_at_usd : null);
  return typeof previous === 'number' && Number.isFinite(previous) && previous > usd ? previous : null;
}

/** Enrich an already selected batch; this is never a global filter or a pagination substitute. */
export async function catalogMetadataMap(ids: readonly string[], read: (ids: string[]) => Promise<CatalogMetadata[]>) {
  const unique = [...new Set(ids)];
  const rows: CatalogMetadata[] = [];
  for (let start = 0; start < unique.length; start += 100) rows.push(...await read(unique.slice(start, start + 100)));
  return Object.fromEntries(rows.map(row => [row.product_id, row]));
}

/** Hide only the already-selected generic option, never meaningful choices or URL recovery. */
export function isRedundantSingleOption(variants: readonly { id: string; title: string; options?: Record<string, string>; color?: string | null }[], selectedId: string | undefined): boolean {
  if (variants.length !== 1) return false;
  const only = variants[0];
  if (!only) return false;
  return only.id === selectedId
    && only.title.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === 'unica'
    && Object.keys(only.options ?? {}).length === 0
    && !only.color?.trim();
}
