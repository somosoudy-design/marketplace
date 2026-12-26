import { describe, test, expect } from 'vitest';
import { catalogParams, storeParams, rangeLabel } from '../../apps/mobile/src/lib/catalog-params';
describe('Continuidad de búsqueda al abrir una tienda', () => {
  test('admite únicamente filtros y toma la tienda de la ruta', () => {
    const p = storeParams({
      slug: ' casa ',
      title: 'ajeno',
      store: 'externa',
      access_token: 'prueba',
      q: ' USB-C ',
      availability: 'on_order',
      category: 'audio',
      sort: 'newest',
      min: '0',
      max: '19,90',
    });
    expect(p).toEqual({
      slug: 'casa',
      q: 'USB-C',
      availability: 'on_order',
      category: 'audio',
      sort: 'newest',
      min: '0',
      max: '19,90',
    });
    expect(catalogParams(p)).toMatchObject({
      issue: null,
      initial: {
        query: 'USB-C',
        sort: 'newest',
        category: 'audio',
        availability: ['on_order'],
        minPrice: 0,
        maxPrice: 19.9,
      },
    });
  });
  test.each([
    { sort: 'test' },
    { max: '0.0.0' },
    { min: '1', max: '0' },
    { category: ['a', 'b'] },
    { availability: 'none' },
    { collection: ['a', 'b'] },
  ])('nunca amplía parámetros ambiguos %o', (params) => {
    expect(catalogParams(storeParams({ slug: 'tienda', ...params })).issue).toBeTruthy();
  });
  test('formato venezolano y exacto, incluido un límite de cero', () => {
    expect(rangeLabel(11.09, 19.9)).toBe('11,09 a 19,90 USD');
    expect(rangeLabel(null, 0)).toBe('Hasta 0 USD');
    expect(rangeLabel(14, 14)).toBe('14 USD');
    expect(rangeLabel(0, null)).toBe('Desde 0 USD');
  });
});
