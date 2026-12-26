import { describe, expect, it, vi } from 'vitest';
import { favoriteEntries, filterSaved, setSavedProduct } from '../src/favorite-state';
const items = Array.from({ length: 441 }, (_, i) => ({ product_id: 'producto-' + i, created_at: '2026-12-18' }));
describe('Lista de guardados', () => {
  it.each([0, 199, 200, 201, 400, 441])('lee todos los %i elementos sin pedir una página vacía', async (size) => {
    const source = items.slice(0, size);
    const read = vi.fn(async (from: number, to: number) => source.slice(from, to + 1));
    expect(await favoriteEntries(read)).toEqual(source);
    expect(read).toHaveBeenCalledTimes(Math.max(1, Math.ceil(size / 200)));
  });
  it('no repite la lista indefinidamente si se ignora la fila inicial', async () => {
    await expect(favoriteEntries(async () => items.slice(0, 201))).rejects.toThrow(/lista/);
  });
  it('busca en nombre, tienda y categoría, sin depender de tildes y guiones', () => {
    const cards = [{ title: 'Audífonos USB-C', store_name: 'Canción', category_name: 'Audio' }, { title: 'Otro' }];
    expect(filterSaved(cards, 'CANcion usb c audifonos audio')).toEqual([cards[0]]);
    expect(filterSaved(cards, '')).toBe(cards);
    expect(filterSaved(cards, 'inexistente')).toEqual([]);
  });
  it.each([true, false])('comprueba una respuesta perdida al cambiar el corazón a %s', async (on) => {
    const api = {
      account: {
        setFavorite: vi.fn(async () => {
          throw Error('falló la conexión');
        }),
        favoritesForBuyer: vi.fn(async () => (on ? items : [])),
      },
    };
    const assertCurrent = vi.fn(async () => {});
    await setSavedProduct({ actorId: 'persona', api, assertCurrent }, 'persona', 'producto-1', on);
    expect(api.account.setFavorite).toHaveBeenCalledTimes(1);
    expect(api.account.favoritesForBuyer).toHaveBeenCalledWith('persona');
    expect(assertCurrent).toHaveBeenCalledTimes(3);
    await expect(
      setSavedProduct({ actorId: 'persona', api, assertCurrent }, 'persona', 'producto-1', !on),
    ).rejects.toThrow('conexión');
  });
  it('no consulta ni modifica favoritos de otra cuenta', async () => {
    const api = { account: { setFavorite: vi.fn(), favoritesForBuyer: vi.fn() } };
    await expect(
      setSavedProduct({ actorId: 'otra', api, assertCurrent: vi.fn() }, 'persona', 'producto-1', true),
    ).rejects.toThrow(/sesión/);
    expect(api.account.setFavorite).not.toHaveBeenCalled();
    expect(api.account.favoritesForBuyer).not.toHaveBeenCalled();
  });
});
