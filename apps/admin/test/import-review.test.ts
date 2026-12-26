import { describe, it, expect } from 'vitest';
import {
  importLink,
  imageIssue,
  variantIssues,
  validImportPhoto,
  consistentPrices,
  draftFrom,
  type ImportRow,
} from '../src/lib/import-review';
const row: ImportRow = {
  id: 'x',
  url: 'https://example.com/item',
  provider: 'generic',
  status: 'extracted',
  message: null,
  created_at: '',
  product_id: null,
  extracted: {
    title: 'Ejemplo',
    sku: null,
    brand: null,
    description: null,
    price: 21,
    currency: 'USD',
    images: ['https://example.org/media', 'https://example.org/media', 'data:text/plain,foo'],
    variants: [],
  },
};
describe('Importación de catálogo', () => {
  it('rechaza enlaces sin origen público y credenciales', () => {
    for (const value of [
      'mailto:test@example.com',
      'bad',
      'https://user:pass@example.com',
      'http://localhost:9999/',
      'javascript:void(0)',
    ])
      expect(importLink(value)).toBeNull();
    expect(importLink(' https://example.com/a ')).toBe('https://example.com/a');
  });
  it('separa costos, revisión de derechos y precio sugerido', () => {
    const d = draftFrom(row, 'store');
    expect(d).toMatchObject({ cost: '21', price: '', saveCost: false, follow: false });
    expect(d.images).toEqual([{ url: 'https://example.org/media', include: true, rights: false }]);
    expect(imageIssue(d.images, [])).toContain('derechos');
    expect(
      imageIssue(
        d.images.map((x) => ({ ...x, include: false })),
        [],
      ),
    ).toBeNull();
    expect(
      imageIssue(Array(8).fill({ ...d.images[0], rights: true }), [
        { file: {} as File, rights: true, preview: 'blob' },
      ]),
    ).toContain('8');
  });
  it('comprueba formato de archivo y límites', () => {
    expect(validImportPhoto({ size: 5 * 1024 * 1024, type: 'image/png' })).toBe(true);
    for (const input of [
      { size: 5 * 1024 * 1024 + 1, type: 'image/png' },
      { size: 1, type: 'image/svg+xml' },
      { size: 0, type: 'image/webp' },
    ])
      expect(validImportPhoto(input)).toBe(false);
  });
  it('valida la variante afectada y mantiene manuales los precios diferenciados', () => {
    const one = { title: 'Negro', sku: 'ABC', price: '' };
    const two = { title: 'Blanco', sku: ' ABC ', price: '29,90' };
    expect(
      variantIssues([one, two, { ...one, sku: '', price: '0' }, { ...one, title: ' ' }]).map((i) => i?.field),
    ).toEqual([undefined, 'sku', 'price', 'title']);
    const d = { ...draftFrom(row, 'store'), price: '29,90', variants: [one, two] };
    expect(consistentPrices(d, '29.90')).toBe(true);
    expect(consistentPrices({ ...d, variants: [{ ...one, price: '28' }] }, '29.90')).toBe(false);
    expect(consistentPrices(d, undefined)).toBe(false);
  });
});
