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

type WrittenOption = { title: string; options?: Record<string, string> | null; color?: string | null };
function stated(option: WrittenOption, match: RegExp) {
  const values = Object.entries(option.options ?? {})
    .filter(([k, v]) => match.test(k.trim()) && typeof v === 'string' && v.trim())
    .map(([, v]) => v.trim());
  return new Set(values).size > 1 ? null : values[0];
}

/** Losslessly read explicit attributes used in older titles. Nothing here
 * selects an item or changes its id, eligibility, price, ordering or images. */
export function printedOption(option: WrittenOption, shades = false) {
  const name = option.title?.trim() ?? '';
  const part = name.match(/^(?:(.+?)\s+\/\s+)?talla\s+((?:petite\s+)?(?:[2-9]?X{0,4}[SL]|M|\d{1,3}(?:[,.]\d)?))$/iu);
  const size = stated(option, /^(?:talla|tamaño|size)$/i);
  const color = stated(option, /^(?:color|colour|tono)$/i);
  const sizeText = part?.[2];
  const prefix = part?.[1]?.trim() ?? '';
  const consistent = size === undefined || (!!size && sizeText?.toLowerCase() === size.toLowerCase());
  const tone = /^tono\s+\S/i.test(name);
  return {
    size: size === null || (sizeText && !consistent) ? undefined : (size ?? sizeText),
    ambiguousColor: color === null,
    sizePart: consistent ? sizeText : undefined,
    prefix,
    letter: name.match(/^letra\s+([A-ZÑ])$/iu)?.[1],
    model: /^iPhone (?:\d{1,2}[A-Za-z]?|Air)(?: (?:Plus|Pro(?: Max)?|mini|Max|Air))?$/i.test(name),
    tone,
    color:
      color === null
        ? undefined
        : (color ??
          (option.color?.trim() || ((tone || shades) && name && !/^[uú]nica$/iu.test(name) ? name : undefined))),
    material: stated(option, /^material$/i) ?? undefined,
  };
}

export function optionPresentation(
  variants: readonly (WrittenOption & { id: string })[],
  declared: string,
  axis?: 'Color' | 'Tono',
) {
  const facts = variants.map((v) => printedOption(v, !!axis));
  const distinct = (values: (string | undefined)[]) =>
    values.length > 1 && values.every(Boolean) && new Set(values.map((s) => s?.toLowerCase())).size === values.length;
  const uniform = new Set(facts.map((f) => f.prefix)).size === 1;
  const simple = variants.every(
    (v) =>
      !v.color?.trim() &&
      !Object.entries(v.options ?? {}).some(([k, val]) => val?.trim() && !/^(?:talla|size|tamaño)$/i.test(k.trim())),
  );
  const sizes = simple && uniform && distinct(facts.map((f) => f.sizePart)) && /^(?:opciones|talla)$/i.test(declared);
  const letters =
    variants.every((v) => !v.color?.trim() && !Object.values(v.options ?? {}).some((val) => val?.trim())) &&
    distinct(facts.map((f) => f.letter)) &&
    /^(?:opciones|letra)$/i.test(declared);
  const compact = sizes || letters;
  const many = variants.length >= 8 && !compact;
  const heading = sizes
    ? 'Talla'
    : letters
      ? 'Letra'
      : declared !== 'Opciones'
        ? declared
        : (axis ??
          (facts.length && facts.every((f) => f.tone)
            ? 'Tono'
            : facts.length && facts.every((f) => f.model)
              ? 'Modelo de iPhone'
              : 'Opciones'));
  const short = new Map<string, string>();
  if (compact) variants.forEach((v, i) => short.set(v.id, sizes ? facts[i]!.sizePart! : facts[i]!.letter!));
  return {
    heading,
    prefix: sizes ? facts[0]!.prefix : '',
    mode: sizes ? 'sizes' : letters ? 'letters' : many ? 'list' : 'choices',
    short,
  };
}
