import { describe, test, expect, vi } from 'vitest';
import { publicOffersBySlug, offerWithVariant, choicePage, type LegacyOffer } from '../src/product-destinations';
import type { KoraClient } from '../src/client';
function setup(data: unknown, error: unknown = null) {
  const run = Promise.resolve({ data, error });
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    limit: vi.fn(() => run),
    range: vi.fn(() => run),
    order: vi.fn().mockReturnThis(),
  };
  const client = { from: vi.fn(() => query) } as unknown as KoraClient;
  return { query, client };
}
describe('nombres repetidos entre tiendas', () => {
  const a: LegacyOffer = {
    id: 'a',
    slug: 'uno',
    title: 'Producto',
    store_name: 'Uno',
    store_id: 's1',
    store_kind: 'seller',
    store_slug: 'uno',
    store_status: 'active',
    moderation_status: 'published',
    image_path: null,
    is_demo: false,
  };
  const b: LegacyOffer = { ...a, id: 'b', store_name: 'Dos', store_id: 's2', store_slug: 'dos' };
  const variant = 'cb14ec8d-fb58-4abb-99a3-e91956b693e6';
  test('no se toma el primer nombre por defecto y las páginas conservan su orden', async () => {
    const { client, query } = setup([a, b]);
    expect(await publicOffersBySlug(client, 'uno', 2)).toEqual([a, b]);
    expect(query.range).toHaveBeenCalledWith(24, 48);
    expect(query.eq.mock.calls).toEqual([
      ['slug', 'uno'],
      ['moderation_status', 'published'],
      ['store_status', 'active'],
    ]);
    expect(query.order.mock.calls).toEqual([['store_name'], ['id']]);
    for (const p of ['0', '-1', '2x', '0.5', '10000', ['2', '3']]) expect(choicePage(p)).toEqual(1);
    expect(choicePage('10')).toEqual(10);
  });
  test('una respuesta incompleta o de otra tienda impide una decisión automática', async () => {
    for (const change of [
      { store_id: null },
      { slug: 'otro' },
      { store_status: 'pending' },
      { moderation_status: 'pending' },
    ])
      await expect(publicOffersBySlug(setup([a, { ...b, ...change }]).client, 'uno')).rejects.toThrow();
    await expect(publicOffersBySlug(setup([], 'red').client, 'uno')).rejects.toBe('red');
    expect(await publicOffersBySlug(setup([]).client, 'uno')).toEqual([]);
  });
  test('solo la variante de la ficha y el identificador exactos resuelven el empate', async () => {
    const { client, query } = setup([{ id: variant, product_id: 'b' }]);
    expect(await offerWithVariant(client, [a, b], undefined)).toBeNull();
    expect(await offerWithVariant(client, [a, b], '')).toBeNull();
    expect(client.from).not.toHaveBeenCalled();
    expect(await offerWithVariant(client, [a, b], variant)).toBe(b);
    expect(query.in).toHaveBeenCalledWith('product_id', ['a', 'b']);
    expect(await offerWithVariant(client, [a], variant)).toBeNull();
    expect(await offerWithVariant(setup([{ id: 'otro', product_id: 'a' }]).client, [a, b], variant)).toBeNull();
  });
});
