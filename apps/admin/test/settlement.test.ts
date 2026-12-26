import { describe, expect, test } from 'vitest';
import { readBalance, totalBalances, sameBalance, payoutAmount } from '../src/lib/settlement';
const sample = { available_usd: 120.3, scheduled_usd: 20.2, paid_out_usd: 7.2, pending_usd: 10, commissions_usd: 0 };
const b = readBalance(sample);
describe('liquidaciones', () => {
  test('distingue lo programado y no compensa deudas entre tiendas', () => {
    expect(b.free_usd).toBe(100.1);
    const debt = readBalance({ ...sample, available_usd: -6.3, scheduled_usd: 0 });
    expect(debt.free_usd).toBe(0);
    expect(totalBalances([b, debt])).toEqual({ ...b, available_usd: 114, paid_out_usd: 14.4, pending_usd: 20 });
    expect(totalBalances([])).toBeNull();
    expect(sameBalance(b, debt)).toBe(false);
    expect(sameBalance(b, readBalance({ ...sample, scheduled_usd: 22 }))).toBe(false);
    expect(sameBalance(b, readBalance({ ...sample, pending_usd: 27 }))).toBe(true);
  });
  test('la comparación se hace en centavos', () => {
    expect(readBalance({ ...sample, available_usd: 0.3, scheduled_usd: 0.2 }).free_usd).toBe(0.1);
    expect(payoutAmount('100,10', 'schedule', b).amount).toBe(100.1);
    expect(payoutAmount('100,11', 'schedule', b).amount).toBeNull();
    expect(payoutAmount('150,10', 'credit', b).amount).toBe(150.1);
    expect(payoutAmount('150,10', 'debit', b).amount).toBe(-150.1);
  });
  test.each(['.1', 'abc', '-5,00', '0', '1e6', '1,123', 'Infinity', '0x10', '  ', '1000000000000,00'])(
    'no acepta %s',
    (input) => {
      for (const choice of ['credit', 'debit', 'schedule'] as const)
        expect(payoutAmount(input, choice, b).amount).toBeNull();
    },
  );
  test.each([null, undefined, NaN, Infinity, 1.001, 1e30, ''])(
    'no convierte una respuesta incompleta en un total cero %s',
    (value) => {
      expect(() => readBalance({ ...sample, paid_out_usd: value })).toThrow();
    },
  );
});
