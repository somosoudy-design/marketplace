import { describe, test, expect, vi } from 'vitest';
import type { KoraClient } from '../src/client';
import type { CollectionBlock, ProductCard, SearchParams } from '../src/types';
import {
  canFeature,
  collectionHighlights,
  duringPublication,
  editorialOrder,
  orderedCollection,
  readCollection,
} from '../src/collections';
const published = {
  id: '123',
  slug: 'sonido',
  title: ' Audio en casa ',
  subtitle: ' ',
  active: true,
  starts_at: null,
  ends_at: null,
};
const item = {
  id: 'a',
  price_usd: 9,
  availability: 'available',
  stock_total: 1,
  store_status: 'active',
  is_demo: false,
  moderation_status: 'published',
} as ProductCard;
function source(rows: unknown[], error: unknown = null) {
  const result = Promise.resolve({ data: rows, error });
  const builder = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn(() => result),
    range: vi.fn(() => result),
  };
  const client = { from: vi.fn(() => builder) } as unknown as KoraClient;
  return { builder, client };
}
describe('colecciones públicas', () => {
  test('límites de Venezuela y de publicación también para staff', () => {
    const row = { ...published, starts_at: '2026-12-26T03:00-04:00', ends_at: '2026-12-26T04:00-04:00' };
    const begin = Date.parse('2026-12-26T07:00:00Z');
    expect(duringPublication(row, begin - 1)).toBe(false);
    expect(duringPublication(row, begin)).toBe(true);
    expect(duringPublication(row, begin + 3599999)).toBe(true);
    expect(duringPublication(row, begin + 3600000)).toBe(false);
    expect(duringPublication({ ...row, active: false }, begin)).toBe(false);
    expect(duringPublication({ ...row, ends_at: '!' }, begin)).toBe(false);
  });
  test('solo devuelve el contexto de la colección solicitada sin exponer borradores', async () => {
    const { client, builder } = source([published]);
    expect(await readCollection(client, 'sonido')).toEqual({
      slug: 'sonido',
      id: '123',
      title: 'Audio en casa',
      subtitle: null,
      ends_at: null,
    });
    expect(builder.eq).toHaveBeenCalledWith('active', true);
    expect(await readCollection(client, 'otras')).toBeNull();
    expect(await readCollection(source([{ ...published, active: false }]).client, 'sonido')).toBeNull();
    expect(await readCollection(source([]).client, 'sonido')).toBeNull();
    await expect(readCollection(source([], new Error('red')).client, 'sonido')).rejects.toThrow('red');
  });
  test('tarjeta de portada sin anuncios de prueba, pausados, tiendas inactivas, sin precio o agotados', () => {
    for (const change of [
      { is_demo: true },
      { store_status: 'pending' },
      { stock_total: 0 },
      { price_usd: NaN },
      { price_usd: 0 },
      { availability: 'sold_out' },
      { availability: 'unavailable' },
      { moderation_status: 'pending' },
    ]) {
      expect(canFeature({ ...item, ...change } as ProductCard)).toBe(false);
    }
    expect(canFeature({ ...item, availability: 'on_order', stock_total: null })).toBe(true);
    const b = {
      ...published,
      layout: 'rail',
      tone: 'mint',
      products: [item, { ...item, is_demo: true }],
    } as CollectionBlock;
    expect(collectionHighlights([{ ...b, products: [] }, b, b])).toEqual([
      { ...b, title: 'Audio en casa', subtitle: null, products: [item] },
    ]);
  });
  test('el orden seleccionado por el comprador y sus filtros tienen prioridad', () => {
    expect(editorialOrder({ collection: 'sonido', availability: [], sort: 'relevance' })).toBe(true);
    expect(editorialOrder({})).toBe(false);
    for (const extra of [
      { store: 'una' },
      { category: 'audio' },
      { query: 'usb' },
      { availability: ['on_order'] },
      { minPrice: 0 },
      { maxPrice: 80 },
      { sort: 'price_asc' },
      { sort: 'newest' },
    ] as SearchParams[]) {
      expect(editorialOrder({ collection: 'sonido', ...extra })).toBe(false);
    }
  });
  test('paginación estable, omite duplicados, tarjetas retiradas y las de otra colección', async () => {
    const { client, builder } = source(
      ['b', 'c', 'a', 'b', 'd', 'e'].map((product_id) => ({
        product_id,
        collections: { ...published, slug: product_id === 'd' ? 'otra' : 'sonido', active: product_id !== 'e' },
      })),
    );
    const fetchCards = vi.fn(async () => [
      item,
      { ...item, id: 'b' },
      { ...item, id: 'c', is_demo: true },
      { ...item, id: 'd' },
    ]);
    const page = await orderedCollection(client, { collection: 'sonido', offset: 24, limit: 25 }, fetchCards);
    expect(builder.range).toHaveBeenCalledWith(24, 48);
    expect(builder.order.mock.calls).toEqual([['sort'], ['product_id']]);
    expect(builder.eq).toHaveBeenCalledWith('products.stores.status', 'active');
    expect(fetchCards).toHaveBeenCalledWith(['b', 'c', 'a']);
    expect(page.map((p) => p.id)).toEqual(['b', 'a']);
  });
});
