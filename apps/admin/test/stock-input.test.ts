import { describe, expect, it } from 'vitest';
import { stockInput } from '../src/lib/stock-input';

describe('stock in the panel', () => {
  it('requires an explicit zero to mark a product sold out', () => {
    expect(stockInput('0')).toBe(0);
    expect(stockInput('005')).toBe(5);
    expect(stockInput('2147483647')).toBe(2147483647);
  });

  it.each(['', ' ', '1e2', '1.3', '2,5', '-1', '2147483648', 'NaN', '2 3'])(
    'rejects a missing or invalid value %j',
    (input) => {
      expect(stockInput(input)).toBeNull();
    },
  );
});
