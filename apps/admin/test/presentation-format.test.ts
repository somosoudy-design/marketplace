import { describe, it, expect } from 'vitest';
import { dateTime, date, ago, money } from '../src/lib/format';
describe('Importes y horas del panel', () => {
  it('la hora de Venezuela no deja una letra suelta al cambiar de línea', () => {
    const label = dateTime('2026-12-25T02:32:00Z');
    expect(label).toContain('24');
    expect(label).toMatch(/10:32\u00a0p\.\u00a0m\./i);
    expect(dateTime('2026-12-25T10:20:00Z')).toMatch(/6:20\u00a0a\.\u00a0m\./i);
    expect(date('2026-02-28')).toContain('28');
    expect(date('2026-02-31')).toBe('—');
  });
  it('las fechas que no llegan no rompen tablas ni muestran días imposibles', () => {
    for (const v of ['error de prueba', '', undefined, null]) {
      for (const fn of [dateTime, date, ago]) expect(fn(v)).toBe('—');
    }
  });
  it('no presenta cero, infinito o texto de cálculo en lugar de dinero', () => {
    for (const v of ['', ' ', '1,28', '1e50000', NaN, Infinity, -Infinity, 'error', null, undefined]) {
      for (const c of ['USD', 'USDT', 'VES']) expect(money(v, c)).toBe('—');
    }
    expect(money('0.00', 'USD')).toBe('$0,00 USD');
    expect(money(' 1204.35 ', 'USD')).toBe('$1.204,35 USD');
    expect(money(-24.25, 'USD')).toBe('−$24,25 USD');
    expect(money('0.012346', 'USDT')).toContain('012346');
  });
});
