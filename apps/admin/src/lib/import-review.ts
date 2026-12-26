import type { Availability } from '@kora/core';
import { detectProvider, type ExtractedProduct } from '@kora/core/import';

export function importLink(text: string) {
  try {
    const parsed = new URL(detectProvider(text).url);
    if (parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export type ImportStatus = 'pending' | 'extracted' | 'manual_required' | 'failed' | 'published';
export interface ImportRow {
  id: string;
  url: string;
  provider: string | null;
  status: ImportStatus;
  extracted: ExtractedProduct | null;
  message: string | null;
  product_id: string | null;
  created_at: string;
}
export interface Provider {
  key: string;
  name: string;
  policy: 'metadata' | 'manual';
  note: string;
}

export const PRICE = /^\d{1,7}([.,]\d{1,2})?$/;

export interface Draft {
  importId: string;
  sourceStatus: ImportStatus;
  url: string;
  provider: string | null;
  title: string;
  subtitle: string;
  description: string;
  storeId: string;
  categoryId: string;
  price: string;
  /** what we pay per unit; entered to simulate a price. Saving is explicit. */
  cost: string;
  saveCost: boolean;
  follow: boolean;
  compareAt: string;
  availability: Availability;
  weight: string;
  variants: { title: string; price: string; sku: string }[];
  images: { url: string; include: boolean; rights: boolean }[];
  files: { file: File; preview: string; rights: boolean }[];
  refPrice: number | null;
  refCurrency: string | null;
}

export function draftFrom(row: ImportRow, storeId: string): Draft {
  const x = row.extracted;
  return {
    importId: row.id,
    sourceStatus: row.status,
    saveCost: false,
    follow: false,
    url: row.url,
    provider: row.provider,
    title: (x?.title ?? '').slice(0, 140),
    subtitle: x?.brand ? x.brand.slice(0, 140) : '',
    description: (x?.description ?? '').slice(0, 8000),
    storeId,
    categoryId: '',
    price: '',
    cost: x?.currency === 'USD' && x.price ? String(x.price) : '',
    compareAt: '',
    availability: 'on_order',
    weight: '0.5',
    variants: (x?.variants ?? [])
      .slice(0, 20)
      .map((v) => ({ title: v.title.slice(0, 80), price: '', sku: v.sku ?? '' })),
    images: [...new Set(x?.images ?? [])]
      .map(importLink)
      .filter((url): url is string => !!url)
      .slice(0, 8)
      .map((url) => ({ url, include: true, rights: false })),
    files: [],
    refPrice: x?.price ?? null,
    refCurrency: x?.currency ?? null,
  };
}

export const host = (u: string) => {
  try {
    const x = new URL(u);
    return (
      x.hostname.replace(/^www\./, '') +
      (x.pathname.length > 1 ? x.pathname.slice(0, 48) + (x.pathname.length > 48 ? '…' : '') : '')
    );
  } catch {
    return 'Enlace no disponible';
  }
};

export function variantIssues(variants: Draft['variants']) {
  const seen = new Set<string>();
  return variants.map((v) => {
    const sku = v.sku.trim();
    const error = !v.title.trim()
      ? { field: 'title', message: 'Indica el nombre de la variante.' }
      : v.price.trim() && (!PRICE.test(v.price.trim()) || Number(v.price.replace(',', '.')) <= 0)
        ? { field: 'price', message: 'Usa un precio mayor que cero o deja el campo vacío para usar el precio general.' }
        : sku && seen.has(sku)
          ? { field: 'sku', message: 'Este SKU ya aparece en otra variante.' }
          : null;
    if (sku) seen.add(sku);
    return error;
  });
}
export function imageIssue(remote: Draft['images'], local: Draft['files']) {
  const included = remote.filter((x) => x.include);
  if (included.length + local.length > 8)
    return 'Puedes incluir hasta 8 imágenes en total. Quita alguna para continuar.';
  if (included.some((i) => !i.rights) || local.some((f) => !f.rights))
    return 'Confirma los derechos de uso de cada imagen incluida, o quítala.';
  return null;
}
export function validImportPhoto(file: Pick<File, 'type' | 'size'>) {
  return file.size > 0 && file.size <= 5 * 1024 * 1024 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
}
export function importNumber(s: string) {
  return s.trim().replace(',', '.');
}
export function consistentPrices(d: Draft, price: string | undefined) {
  return (
    !!price &&
    PRICE.test(d.price.trim()) &&
    Number(importNumber(d.price)) === Number(price) &&
    !d.variants.some((v) => v.price.trim() && Number(importNumber(v.price)) !== Number(price))
  );
}
