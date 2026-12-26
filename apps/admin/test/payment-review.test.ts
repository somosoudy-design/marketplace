import { describe, it, expect } from 'vitest';
import { reviewDecision, reviewable } from '../src/lib/payment-review';
import { decimalInput } from '../src/lib/decimal-input';
describe('Revisión manual de pagos sin efectos externos', () => {
  it.each([
    '',
    '  ',
    '1,',
    '1,000',
    '1.999',
    '1 2',
    '12.5.2',
    '-10',
    '0',
    '10e1',
    'NaN',
    'Infinity',
    'null',
    '0x10',
    '10,00',
    '10,01',
    '9999999999999999999',
  ])('no prepara una aprobación parcial con «%s»', (amount) => {
    expect(reviewDecision('partial', 10, amount, 'Mi nota', '').decision).toBeNull();
  });
  it.each([
    ['0,01', 0.01],
    ['1.234,50', 1234.5],
    ['1,234.50', 1234.5],
    ['1.10', 1.1],
    [' 15,6 ', 15.6],
  ] as const)('lee %s y mantiene el abono exacto', (amount, value) => {
    expect(reviewDecision('partial', '1550.00', amount, ' Mi nota ', 'no enviar').decision).toEqual({
      approve: true,
      options: { amountReceived: value, reason: 'Mi nota' },
    });
  });
  it('distingue revisión, total, abono y mensaje al comprador', () => {
    expect(reviewDecision('view', 50, '10', 'Nota', 'Texto').decision).toBeNull();
    expect(reviewDecision('reject', 50, '10', 'Nota', ' ').decision).toBeNull();
    expect(reviewDecision('partial', 50, '10', ' ', 'Texto').decision).toBeNull();
    expect(reviewDecision('full', 50, '1', 'Solo equipo', 'Solo comprador').decision).toEqual({
      approve: true,
      options: {},
    });
    expect(reviewDecision('reject', 50, '1', 'Solo equipo', ' Solo comprador ').decision).toEqual({
      approve: false,
      options: { reason: 'Solo comprador' },
    });
    expect(reviewDecision('full', 'NaN', '', '', '').decision).toBeNull();
  });
  it('conserva solo los estados admitidos por el servidor', () => {
    expect(
      ['pending_verification', 'processing', 'confirmed', 'rejected', 'failed', 'refunded', ''].filter(reviewable),
    ).toEqual(['pending_verification', 'processing']);
  });
  it('respeta la precisión sin redondeos ni notación científica', () => {
    expect(decimalInput('9,90')).toBe(9.9);
    expect(decimalInput('0.125')).toBeNull();
    expect(decimalInput('0.125', 3)).toBe(0.125);
    expect(decimalInput('1e2')).toBeNull();
    expect(decimalInput('5.00', 0)).toBeNull();
    expect(decimalInput('5', 0)).toBe(5);
  });
});
