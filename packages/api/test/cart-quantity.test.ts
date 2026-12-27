import { it, expect, vi } from 'vitest';
import { cartAdditionReceipt, changeCartQuantity } from '../src/cart-quantity';
const v = 'v1';
const row = (quantity: number, variant_id = v) => ({ variant_id, quantity });
const cart = (...lines: ReturnType<typeof row>[]) => ({
  line_count: lines.length ? 1 : 0,
  groups: lines.length ? [{ lines }] : [],
});
function fake(receipt: unknown, summary = cart(row(2))) {
  const assertCurrent = vi.fn(async () => {});
  const setQuantity = vi.fn(async () => {
    if (receipt instanceof Error) throw receipt;
    return receipt;
  });
  const summaryReviewed = vi.fn(async () => summary);
  return {
    access: { assertCurrent, api: { cart: { setQuantity, summaryReviewed } } },
    setQuantity,
    summaryReviewed,
    assertCurrent,
  };
}
for (const n of [0, 1, 8])
  it('keeps an exact receipt for ' + n, async () => {
    const { access, setQuantity, summaryReviewed } = fake(row(n));
    expect(await changeCartQuantity(access, v, n)).toEqual({ variantId: v, quantity: n, notice: null });
    expect(setQuantity).toHaveBeenCalledWith(v, n);
    expect(summaryReviewed).not.toHaveBeenCalled();
  });
it('announces a lower stock or order limit without calculating a total', async () => {
  const { access } = fake(row(1));
  const result = await changeCartQuantity(access, v, 3);
  expect(result.quantity).toBe(1);
  expect(result.notice).toContain('3 unidades');
  expect(result.notice).toContain('1 unidad.');
});
for (const n of [0, 2])
  it('recovers the saved selection after losing the receipt for ' + n, async () => {
    const { access, setQuantity, summaryReviewed } = fake(Error('lost'), cart(row(4, 'v2'), ...(n ? [row(n)] : [])));
    expect((await changeCartQuantity(access, v, n)).quantity).toBe(n);
    expect(setQuantity).toHaveBeenCalledTimes(1);
    expect(summaryReviewed).toHaveBeenCalledTimes(1);
  });
for (const [i, receipt] of [null, row(0), row(-1), row(2, 'other'), row(3), row(1.5), Error('network')].entries())
  it('rejects unverified assignment ' + i, async () => {
    const { access, setQuantity, summaryReviewed } = fake(receipt, cart(row(1)));
    await expect(changeCartQuantity(access, v, 2)).rejects.toThrow('confirmar la cantidad');
    expect(summaryReviewed).toHaveBeenCalledTimes(1);
    expect(setQuantity).toHaveBeenCalledTimes(1);
  });
for (const [i, invalid] of [
  { ...cart(), line_count: 1 },
  { groups: [{ lines: [] }], line_count: 1 },
  { ...cart(row(1, 'v2'), row(2, 'v3')), line_count: 2 },
  cart(row(1), row(1)),
  cart(row(-1, 'other')),
  cart(row(2)),
  cart(row(1, '')),
].entries())
  it('does not infer removal from incomplete state ' + i, async () => {
    const { access } = fake(null, invalid);
    await expect(changeCartQuantity(access, v, 0)).rejects.toThrow('quitó');
  });
it('does not retry writes on failed verification reads', async () => {
  const { access, summaryReviewed, setQuantity } = fake(null);
  summaryReviewed.mockRejectedValueOnce(Error('no connection'));
  await expect(changeCartQuantity(access, v, 2)).rejects.toThrow('confirmar');
  expect(setQuantity).toHaveBeenCalledTimes(1);
});
for (const n of [0, 1, 2])
  it('stops on a session change at step ' + n, async () => {
    const { access, assertCurrent, summaryReviewed, setQuantity } = fake(null);
    let i = 0;
    assertCurrent.mockImplementation(async () => {
      if (i++ === n) throw Error('new account');
    });
    await expect(changeCartQuantity(access, v, 2)).rejects.toThrow('new account');
    expect(setQuantity).toHaveBeenCalledTimes(n ? 1 : 0);
    expect(summaryReviewed).toHaveBeenCalledTimes(n === 2 ? 1 : 0);
  });
it('never turns an invalid quantity into a removal', async () => {
  const { access, setQuantity } = fake(null);
  for (const n of [NaN, -1, 0.5, Infinity]) await expect(changeCartQuantity(access, v, n)).rejects.toThrow('cantidad');
  expect(setQuantity).not.toHaveBeenCalled();
});

it('an add confirms the total for the selected option and indicates a replay', () => {
  for (const replayed of [true, false])
    for (const quantity of [1, 30, 100]) {
      const receipt = { ...row(quantity), replayed };
      expect(cartAdditionReceipt(v, receipt)).toEqual(receipt);
    }
});
it.each([
  null,
  {},
  row(1),
  { ...row(2, 'two'), replayed: false },
  ...[0, -2, 101, 1.5, NaN, Infinity].map((quantity) => ({ ...row(quantity), replayed: true })),
])('an invalid addition is not reported as confirmed %j', (receipt) => {
  expect(() => cartAdditionReceipt(v, receipt)).toThrow(/confirmar la cantidad/);
});
