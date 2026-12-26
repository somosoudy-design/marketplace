import { describe, expect, it, vi } from 'vitest';
import { createApi } from '../src/api';
import type { KoraClient } from '../src/client';
const address = {
  id: 'addr',
  user_id: 'u',
  label: 'Oficina',
  phone: '0412 555 5555',
  recipient: 'Ana Prueba',
  region_code: 'G',
  city: 'Valencia',
  line1: 'Av. de prueba',
  country_code: 'VE',
  municipality: null,
  reference: null,
  id_document: null,
  created_at: 'start',
  updated_at: 'v1',
  is_default: true,
};
function setup(...results: unknown[]) {
  const finish = vi.fn(async () => {
    const data = results.shift();
    if (data === 'failed') throw new Error('Respuesta perdida');
    return { data, error: null };
  });
  const builder = {
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: finish,
    maybeSingle: finish,
  };
  const from = vi.fn(() => builder);
  return { from, builder, finish, account: createApi({ from, rpc: vi.fn() } as unknown as KoraClient).account };
}
describe('Libreta de direcciones', () => {
  it('al editar compara titular, versión e identificador y no escribe los metadatos', async () => {
    const { account, builder } = setup(address);
    await account.saveBuyerAddress('u', 'addr', { ...address, id_document: 'v-12345678', is_default: false }, address);
    expect(builder.eq.mock.calls).toEqual([
      ['user_id', 'u'],
      ['id', 'addr'],
      ['updated_at', 'v1'],
    ]);
    const changes = builder.update.mock.calls[0]![0];
    expect(changes).toMatchObject({ id_document: 'V-12345678', is_default: true });
    for (const key of ['user_id', 'id', 'created_at', 'updated_at', 'country_code'])
      expect(changes).not.toHaveProperty(key);
  });
  it('si se perdió una respuesta, lee la misma clave del comprador sin repetir la escritura', async () => {
    const { account, builder } = setup('failed', address);
    expect(await account.saveBuyerAddress('u', 'addr', address)).toEqual(address);
    expect(builder.insert).toHaveBeenCalledTimes(1);
    expect(builder.eq.mock.calls).toEqual([
      ['user_id', 'u'],
      ['id', 'addr'],
    ]);
  });
  it('una versión vieja o ajena nunca se reemplaza', async () => {
    const { account, builder } = setup(null, null);
    await expect(account.saveBuyerAddress('u', 'addr', address, address)).rejects.toThrow('cambió');
    await expect(account.removeBuyerAddress('u', address)).rejects.toThrow('cambió');
    expect(builder.delete).toHaveBeenCalledOnce();
    expect(builder.eq.mock.calls.slice(-3)).toEqual([
      ['id', 'addr'],
      ['user_id', 'u'],
      ['updated_at', 'v1'],
    ]);
    await expect(account.removeBuyerAddress('otro', address)).rejects.toThrow();
    await expect(account.saveBuyerAddress('otro', 'addr', address, address)).rejects.toThrow();
    expect(builder.delete).toHaveBeenCalledOnce();
    expect(builder.update).toHaveBeenCalledOnce();
  });
  it('no confunde una creación diferente ni datos incompletos con un éxito', async () => {
    const { account, finish } = setup('failed', { ...address, city: 'Caracas' }, 'failed', 'failed', { id: 'addr' });
    await expect(account.saveBuyerAddress('u', 'addr', address)).rejects.toThrow('cambió');
    await expect(account.saveBuyerAddress('u', 'addr', address)).rejects.toThrow('confirmar el guardado');
    await account.removeBuyerAddress('u', address);
    expect(finish).toHaveBeenCalledTimes(5);
  });
});
