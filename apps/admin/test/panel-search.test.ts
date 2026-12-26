import { describe, expect, it } from 'vitest';
import { sectionHref, sectionMatches } from '../src/lib/panel-search';

describe('panel sections', () => {
  it('supports accentless words, synonyms and group plus label', () => {
    const link = { label:'Tasas de cambio', href:'/admin/tasas' };
    expect(sectionMatches('DOLAR', 'Finanzas', link)).toBe(true);
    expect(sectionMatches('finan  TASA', 'Finanzas', link)).toBe(true);
    expect(sectionMatches('   ', 'Finanzas', link)).toBe(true);
    expect(sectionMatches('vendedores', 'Finanzas', link)).toBe(false);
  });
  it('keeps stock in its own section for administrators and under products for sellers', () => {
    expect(sectionMatches('stock', 'Catálogo', { label:'Inventario',href:'/admin/inventario' })).toBe(true);
    expect(sectionMatches('stock', 'Catálogo', { label:'Productos y moderación',href:'/admin/productos' })).toBe(false);
    expect(sectionMatches('stock', 'Mi tienda', { label:'Productos',href:'/vendedor/productos' })).toBe(true);
  });
});

it('only deep-links a seller inventory query from the product section', () => {
  expect(sectionHref('/vendedor/productos', 'Stock')).toBe('/vendedor/productos?tab=stock');
  expect(sectionHref('/vendedor/productos', 'fichas')).toBe('/vendedor/productos');
  expect(sectionHref('/admin/inventario', 'stock')).toBe('/admin/inventario');
});
