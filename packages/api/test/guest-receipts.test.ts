import { expect, it } from 'vitest';
import { cartCancellationReceipt, cartMergeReceipt, favoritesMergeReceipt } from '../src/guest-receipts';
import type { CartCancelInput } from '../src/types';

const one = { variant_id: 'a', quantity: 7 };
const add: CartCancelInput = { operation: 'add', payload: one };
const merge: CartCancelInput = { operation: 'merge', payload: [one, { variant_id: 'b', quantity: 3 }] };
const done = { state: 'completed', operation: 'merge', result: { accepted: 2 }, replayed: true };
const prior = { state: 'completed', operation: 'add', result: { variant_id: 'a', quantity: 3 }, replayed: true };
const cancelled = { state: 'cancelled', operation: 'merge', replayed: false };
const favorites = { product_ids: ['a', 'b'], accepted: 2, inserted: 1, replayed: false };

for (const replayed of [true, false]) {
  it('matches acknowledged cart lines, not units, replayed=' + replayed, () => {
    const receipt = { accepted: 2, replayed };
    expect(cartMergeReceipt(2, receipt)).toEqual(receipt);
    expect(() => cartMergeReceipt(10, receipt)).toThrow(/siguen guardados/);
  });
  it('accepts a confirmed cancellation only for the requested operation, replayed=' + replayed, () => {
    for (const request of [merge, add]) {
      const receipt = { ...cancelled, operation: request.operation, replayed };
      expect(cartCancellationReceipt(request, receipt)).toEqual(receipt);
    }
  });
  it('accepts reordered or preexisting favorites and matches the set of IDs, replayed=' + replayed, () => {
    const receipt = { ...favorites, replayed, inserted: 0 };
    expect(favoritesMergeReceipt(['B', 'b', 'a'], receipt)).toEqual(receipt);
  });
}

it('uses completed results only as historical receipts, even if the quantity was capped', () => {
  expect(cartCancellationReceipt(merge, done)).toEqual(done);
  expect(cartCancellationReceipt(add, prior)).toEqual(prior);
});
it.each([
  null,
  {},
  true,
  [],
  { accepted: 2 },
  { accepted: 2, replayed: 1 },
  { accepted: 1, replayed: false },
  { accepted: 3, replayed: true },
  { accepted: '2', replayed: true },
])('keeps the guest reservation after an unreliable cart acknowledgement %j', (value) => {
  expect(() => cartMergeReceipt(2, value)).toThrow(/siguen guardados/);
});
it.each([
  null,
  {},
  true,
  prior,
  { ...done, replayed: false },
  { ...done, result: null },
  { ...done, result: { accepted: 10 } },
  { ...done, result: { accepted: 2, replayed: true } },
  { ...done, state: 'cancelled' },
  { ...cancelled, state: 'unknown' },
  { ...cancelled, operation: 'add' },
  { ...cancelled, replayed: null },
  { ...cancelled, result: {} },
])('does not replace a merge on an ambiguous cancellation %j', (value) => {
  expect(() => cartCancellationReceipt(merge, value)).toThrow(/siguen guardados/);
});
it.each([
  null,
  {},
  done,
  { ...prior, result: { variant_id: 'b', quantity: 7 } },
  { ...prior, result: { variant_id: 'a', quantity: 0 } },
  { ...prior, replayed: false },
  cancelled,
])('keeps an unconfirmed addition on an ambiguous cancellation %j', (value) => {
  expect(() => cartCancellationReceipt(add, value)).toThrow(/confirmar/);
});
it.each([
  null,
  {},
  [],
  true,
  { ...favorites, inserted: -1 },
  { ...favorites, inserted: 3 },
  { ...favorites, inserted: 1.5 },
  { ...favorites, accepted: 1 },
  { ...favorites, replayed: 0 },
  ...[[], null, ['a'], ['a', 'c'], ['a', 'a'], ['b', 'A', 'b'], ['a', 1]].map((product_ids) => ({
    ...favorites,
    product_ids,
  })),
])('never drops local favorites on an inconsistent acknowledgement %j', (value) => {
  expect(() => favoritesMergeReceipt(['a', 'b'], value)).toThrow(/siguen guardados/);
});
