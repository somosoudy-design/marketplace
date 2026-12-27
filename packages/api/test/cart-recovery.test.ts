import { createPersistentIntentStore, intentStorageKey, canonicalIntentPayload } from '@kora/core';
import { expect, it, vi } from 'vitest';
import type { CheckoutSummary, ProductDetail } from '../src/types';
import {
  checkCartAddition,
  checkedCartSummary,
  pendingCartAdditions,
  additionProductId,
  matchingAdditionProduct,
  pendingAdditionDescription,
} from '../src/cart-recovery';

const a = 'buyer:a';
const variantId = 'a0a00000-0000-4000-8000-000000000110';
const second = 'a0a00000-0000-4000-8000-000000000111';
const scope = { actorId: a, operation: 'cart.add', slot: variantId };
const original = { variantId, quantity: 2 };
const cancelled = { state: 'cancelled', operation: 'add', replayed: false };
const done = { state: 'completed', operation: 'add', replayed: true, result: { variant_id: variantId, quantity: 4 } };
const empty = { line_count: 0, groups: [], plans: [], issues: 0, items_usd: 0 } as unknown as CheckoutSummary;
const line = { variant_id: variantId, quantity: 1 };
const summary = { ...empty, line_count: 1, groups: [{ lines: [line] }] } as CheckoutSummary;
async function prepare() {
  let n = 0;
  const map = new Map<string, string>();
  const getItem = vi.fn((key: string) => map.get(key) ?? null);
  const store = createPersistentIntentStore(
    {
      getItem,
      setItem(key, value) {
        map.set(key, value);
      },
      removeItem(key) {
        map.delete(key);
      },
    },
    () => 'cart-unique-' + ++n,
    () => n,
  );
  const intent = await store.prepare(scope, original);
  const row = { intent, quantity: 2 };
  const cancelIntent = vi.fn(async (): Promise<unknown> => cancelled);
  const summaryReviewed = vi.fn(async () => summary);
  const access = {
    assertCurrent: vi.fn(async (): Promise<void> => {}),
    api: { cart: { cancelIntent, summaryReviewed } },
  };
  getItem.mockClear();
  return {
    store,
    map,
    row,
    getItem,
    access,
    cancelIntent,
    summaryReviewed,
    check: () => checkCartAddition(access, store, a, row),
  };
}
it('only reads the signed-in account and add namespace, once per slot, in chronological order', async () => {
  const { map, getItem, store, row } = await prepare();
  const next = await store.prepare({ ...scope, slot: second }, { variantId: second, quantity: 1 });
  getItem.mockClear();
  const keys = [...map.keys()].reverse();
  expect(
    await pendingCartAdditions(store, a, [
      'auth',
      intentStorageKey({ ...scope, operation: 'checkout' }),
      intentStorageKey({ ...scope, actorId: a + '2' }),
      ...keys,
      ...keys,
    ]),
  ).toEqual([row, { intent: next, quantity: 1 }]);
  expect(getItem.mock.calls.map(([key]) => key)).toEqual(keys);
});
it('ignores an entry completed between listing and reading', async () => {
  const { map, store } = await prepare();
  const keys = [...map.keys()];
  map.clear();
  expect(await pendingCartAdditions(store, a, keys)).toEqual([]);
});
for (const change of [
  { actorId: 'other' },
  { operation: 'checkout' },
  { slot: second },
  { key: 'invalid\n/intent' },
  { createdAt: 1.2 },
  { createdAt: 1e17 },
  ...[
    { variantId: second, quantity: 2 },
    { ...original, extra: 1 },
    ...[0, 101, -1, 0.5, '2', null].map((quantity) => ({ variantId, quantity })),
  ].map((p) => ({ payloadJson: canonicalIntentPayload(p) })),
]) {
  it('rejects inconsistent or unsafe reservations ' + JSON.stringify(change), async () => {
    const { map, store, row } = await prepare();
    map.set(intentStorageKey(scope), JSON.stringify({ ...row.intent, ...change }));
    await expect(pendingCartAdditions(store, a, [...map.keys()])).rejects.toThrow();
    expect(map.size).toBe(1);
  });
}
for (const reply of [cancelled, { ...cancelled, replayed: true }, done]) {
  it('seals exact original attempt after explicit check ' + JSON.stringify(reply), async () => {
    const { cancelIntent, map, summaryReviewed, check, row } = await prepare();
    cancelIntent.mockResolvedValueOnce(reply);
    const result = await check();
    expect(result.summary).toBe(summary);
    expect(result.notice).toContain(reply.state === 'completed' ? '1 unidad' : 'no se guardó');
    expect(cancelIntent.mock.calls).toEqual([
      [{ operation: 'add', payload: { variant_id: variantId, quantity: 2 } }, row.intent.key],
    ]);
    expect(summaryReviewed).toHaveBeenCalledOnce();
    expect(map.size).toBe(0);
  });
}
it('does not reinsert a later removal after a historical success', async () => {
  const { cancelIntent, summaryReviewed, check } = await prepare();
  cancelIntent.mockResolvedValueOnce(done);
  summaryReviewed.mockResolvedValueOnce(empty);
  expect((await check()).notice).toContain('ya no está');
});
for (const reply of [
  null,
  {},
  { ...done, operation: 'merge' },
  { ...cancelled, result: {} },
  { ...done, result: { variant_id: second, quantity: 1 } },
]) {
  it('keeps local attempt for unverified result ' + JSON.stringify(reply), async () => {
    const { cancelIntent, summaryReviewed, check, map } = await prepare();
    cancelIntent.mockResolvedValueOnce(reply);
    await expect(check()).rejects.toThrow();
    expect(map.size).toBe(1);
    expect(summaryReviewed).not.toHaveBeenCalled();
  });
}
for (const data of [
  null,
  {},
  { ...summary, groups: null },
  { ...summary, groups: [null] },
  { ...summary, plans: 'full' },
  { ...summary, items_usd: -1 },
  { ...summary, line_count: 2 },
  { ...summary, groups: [{ lines: [{ ...line, quantity: 0 }] }] },
  { ...summary, groups: [{ lines: [{ ...line, variant_id: 'x' }] }] },
  { ...summary, line_count: 2, groups: [{ lines: [line, { ...line, variant_id: variantId.toUpperCase() }] }] },
]) {
  it('keeps the same key until a complete cart was observed ' + JSON.stringify(data), async () => {
    const { map, summaryReviewed, check } = await prepare();
    summaryReviewed.mockResolvedValueOnce(data as CheckoutSummary);
    await expect(check()).rejects.toThrow();
    expect(map.size).toBe(1);
  });
}
it('accepts an empty cart', () => expect(checkedCartSummary(empty)).toBe(empty));
for (const phase of ['before', 'request', 'summary', 'after']) {
  it('preserves the key on an interrupted ' + phase, async () => {
    const { map, access, summaryReviewed, check, cancelIntent } = await prepare();
    const error = new Error('interrupted');
    if (phase === 'before') access.assertCurrent.mockRejectedValueOnce(error);
    if (phase === 'request') cancelIntent.mockRejectedValueOnce(error);
    if (phase === 'summary') summaryReviewed.mockRejectedValueOnce(error);
    if (phase === 'after')
      summaryReviewed.mockImplementationOnce(async () => {
        access.assertCurrent.mockRejectedValueOnce(error);
        return summary;
      });
    await expect(check()).rejects.toThrow(error);
    expect(map.size).toBe(1);
    if (phase === 'before') expect(cancelIntent).not.toHaveBeenCalled();
  });
}
for (const during of [false, true]) {
  it('never clears a replacement, during=' + during, async () => {
    const { map, row, cancelIntent, check } = await prepare();
    const replace = () => map.set(intentStorageKey(scope), JSON.stringify({ ...row.intent, createdAt: 30 }));
    if (during)
      cancelIntent.mockImplementationOnce(async () => {
        replace();
        return done;
      });
    else replace();
    await expect(check()).rejects.toThrow();
    expect(JSON.parse(map.get(intentStorageKey(scope))!).createdAt).toBe(30);
    expect(cancelIntent).toHaveBeenCalledTimes(during ? 1 : 0);
  });
}
it('never submits for another actor', async () => {
  const { row, store, access, cancelIntent } = await prepare();
  await expect(checkCartAddition(access, store, 'other', row)).rejects.toThrow();
  expect(cancelIntent).not.toHaveBeenCalled();
});

it('allows two products travelling together even when line_count is one', async () => {
  const together = { ...summary, groups: [{ lines: [line, { ...line, variant_id: second }] }] } as CheckoutSummary;
  const { summaryReviewed, check } = await prepare();
  summaryReviewed.mockResolvedValueOnce(together);
  expect((await check()).summary).toBe(together);
});
it('also accepts distinct deliveries, one of them with multiple products', () => {
  const split = {
    ...summary,
    line_count: 2,
    groups: [
      { lines: [line, { ...line, variant_id: second }] },
      { lines: [{ ...line, variant_id: second.slice(0, -1) + '4' }] },
    ],
  } as CheckoutSummary;
  expect(checkedCartSummary(split)).toBe(split);
});
it('rejects empty groups and duplicate options within a single delivery', () => {
  for (const lines of [[], [line, { ...line, variant_id: variantId.toUpperCase() }]]) {
    expect(() => checkedCartSummary({ ...summary, groups: [{ lines }] } as CheckoutSummary)).toThrow();
  }
});

it('treats a product reference as an optional display hint, never an operation parameter', async () => {
  const { row } = await prepare();
  const productId = 'a0a00000-0000-4000-8000-000000000001';
  const item = { id: productId, title: 'Audífonos', variants: [{ id: variantId }] } as ProductDetail;
  const withId = { ...row, intent: { ...row.intent, productId } };
  expect(additionProductId(row)).toBeUndefined();
  expect(matchingAdditionProduct(row, item)).toBeNull();
  expect(additionProductId(withId)).toBe(productId);
  expect(matchingAdditionProduct(withId, item)).toEqual(item);
  expect(matchingAdditionProduct(withId, { ...item, id: second })).toBeNull();
  expect(matchingAdditionProduct(withId, { ...item, variants: [] })).toBeNull();
  expect(pendingAdditionDescription(withId, empty, item).title).toBe('Audífonos');
  expect(pendingAdditionDescription(row, empty, item).title).toBeUndefined();
});
it('retains only a public catalog identifier for a new attempt, outside the original payload', async () => {
  const { store, map, row } = await prepare();
  await store.complete(row.intent);
  const scopeWithId = { ...scope, productId: second };
  const fresh = await store.prepare(scopeWithId, original);
  expect(fresh.payloadJson).toBe(row.intent.payloadJson);
  const items = await pendingCartAdditions(store, a, [...map.keys()]);
  expect(additionProductId(items[0])).toBe(second);
});
