import { describe, expect, it, vi } from 'vitest';
import { createApi } from '../src/api';
import type { KoraClient } from '../src/client';

function fake() {
  const rpc = vi.fn(async () => ({ data: null, error: null }));
  return { rpc, admin: createApi({ rpc, from: vi.fn() } as unknown as KoraClient).admin };
}
describe('Control manual de tasas', () => {
  it.each([null, undefined, NaN, Infinity, -Infinity, '1.432', -3, 0, 0.000000001, Number.MAX_SAFE_INTEGER])(
    'no transforma una tasa inválida en retirada %s',
    async (v) => {
      const { admin, rpc } = fake();
      await expect(admin.setManualRate('USD/VES', v as number, 60, 'local')).rejects.toThrow();
      expect(rpc).not.toHaveBeenCalled();
    },
  );
  it('separa fijar y retirar', async () => {
    const { admin, rpc } = fake();
    await admin.setManualRate('USD/USDT', 1.00010001, 5, '  Prueba  ');
    await admin.clearManualRate('USDT/VES');
    expect(rpc.mock.calls).toEqual([
      ['set_manual_rate', { p_pair: 'USD/USDT', p_rate: 1.00010001, p_valid_minutes: 5, p_note: 'Prueba' }],
      ['set_manual_rate', { p_pair: 'USDT/VES', p_rate: null, p_valid_minutes: 5, p_note: 'Tasa manual retirada' }],
    ]);
  });
  it('valida motivo y vigencia', async () => {
    const { admin, rpc } = fake();
    for (const minutes of [0, 4, 5.5, Infinity, NaN, 2 ** 31])
      await expect(admin.setManualRate('USD/VES', 1, minutes, 'n')).rejects.toThrow();
    await expect(admin.setManualRate('USD/VES', 1, 5, ' ')).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  });
});
