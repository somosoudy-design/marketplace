import { describe, test, expect } from 'vitest';
import { encodeProductId, decodeProductId, productSharePath, variantFromShare, shareVariant } from '../src/product-url';
describe('enlaces compartidos de producto', () => {
  const first = '0f11e656-1043-4839-81eb-68b57da15666';
  const compact = 'DxHmVhBDSDmB62i1faFWZg';
  const option = 'cb14ec8d-fb58-4abb-99a3-e91956b693e6';
  const short = 'yxTsjftYSruZo-kZVraT5g';
  test('compatibilidad de enlace web anterior y opción compacta', () => {
    expect(decodeProductId(compact)).toBe(first);
    expect(encodeProductId(first.toUpperCase())).toBe(compact);
    expect(productSharePath('monstera', option, first)).toBe('/p/i/' + compact + '?v=' + short);
    expect(productSharePath('pieza de prueba')).toBe('/p/pieza%20de%20prueba');
  });
  test('los cuatro finales válidos y bytes altos mantienen los 16 bytes exactos', () => {
    for (let i = 0; i < 256; i++) {
      const last = i.toString(16).padStart(2, '0');
      const value = 'ffffffff-ffff-ffff-ffff-ffffffffff' + last;
      const code = encodeProductId(value)!;
      expect(code).toHaveLength(22);
      expect(code).toMatch(/^[A-Za-z0-9_-]{21}[AQgw]$/);
      expect(decodeProductId(code)).toBe(value);
    }
    expect(encodeProductId('ffffffff-ffff-ffff-ffff-ffffffffffff')).toBe('_'.repeat(21) + 'w');
    expect(encodeProductId('00000000-0000-0000-0000-000000000000')).toBe('A'.repeat(22));
  });
  test('solo se acepta una opción completa y nunca se elige otra ante una selección rota', () => {
    expect(variantFromShare(undefined, undefined)).toBeUndefined();
    expect(variantFromShare(undefined, short)).toBe(option);
    expect(variantFromShare(option.toUpperCase(), undefined)).toBe(option);
    expect(variantFromShare(option, short)).toBe('');
    expect(variantFromShare([option, first], undefined)).toBe('');
    expect(variantFromShare(undefined, [short, compact])).toBe('');
    expect(variantFromShare(undefined, 'x')).toBe('');
    expect(shareVariant(['123'])).toBeUndefined();
    expect(decodeProductId(compact.slice(0, -1) + 'h')).toBe('');
    expect(decodeProductId(short + '=')).toBe('');
  });
});
