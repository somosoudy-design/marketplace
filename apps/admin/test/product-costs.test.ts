import { expect, it } from 'vitest';
import type { SellerReviewedPricing } from '@kora/api';
import { productCostsDraft, productCostsPatch, productCostsErrors } from '@/components/ProductCosts';

const data: SellerReviewedPricing = {
  product_id: 'a',
  weight_kg: 1,
  rule: {},
  snapshot: null,
  costs: null,
  variants: [
    { variant_id: 'one', title: 'Verde', cost_usd: 12.5, price_usd: 49, breakdown: null },
    { variant_id: 'two', title: 'Cielo', cost_usd: 40, price_usd: 67, breakdown: null },
  ],
};
const original = productCostsDraft(data);

it('displays a local decimal and does not reprice when formatting or ordering changes', () => {
  expect(original.costs.one).toBe('12,5');
  expect(original.auto).toBe(true);
  expect(productCostsPatch(data, { ...original, costs: { two: '040.00', one: '12,50' }, url: '  ' })).toEqual({});
});
it('does not treat missing entries or unrelated variants as a removal', () => {
  expect(productCostsPatch(data, { ...original, costs: { three: '15' } })).toEqual({});
});
it('sends only explicit edits, including a cleared variant and a delivery override of zero', () => {
  expect(
    productCostsPatch(data, {
      ...original,
      auto: false,
      freight: '0,00',
      margin: '30',
      logistics: '11.5',
      costs: { two: ' ', one: '12,50' },
    }),
  ).toEqual({
    costs: { auto_price: false, freight_usd: 0, margin_pct: 30, logistics_usd: 11.5 },
    variantCosts: [{ variant_id: 'two', cost_usd: null }],
  });
});
it('keeps unchanged common overrides out of a single price edit', () => {
  const state = {
    ...data,
    costs: {
      source: 'otro',
      source_url: 'https://tienda.example/test',
      freight_usd: 0,
      margin_pct: 30,
      logistics_usd: 2.3,
      auto_price: false,
    } as NonNullable<SellerReviewedPricing['costs']>,
  };
  const current = productCostsDraft(state);
  expect(
    productCostsPatch(state, {
      ...current,
      freight: '0.00',
      logistics: '2.30',
      margin: '30,0',
      url: current.url + ' ',
      costs: { one: '10,35' },
    }),
  ).toEqual({ costs: {}, variantCosts: [{ variant_id: 'one', cost_usd: 10.35 }] });
});
it.each(['0', '-1', '10,999', '2.2.2', '1000000,01', '10e1', '+2', 'Infinity'])(
  'blocks invalid variant cost %s',
  (value) => {
    expect(productCostsErrors({ ...original, costs: { one: value } }).costs).toBeTruthy();
  },
);
it.each(['', '0,01', '1000000.00', '12.50'])('permits the explicit absence or valid amount %s', (value) => {
  expect(productCostsErrors({ ...original, costs: { one: value } }).costs).toBeNull();
});
it.each([
  'ftp://proveedor.test',
  'https://',
  'https://name@dominio.test',
  'https://name:pass@dominio.test',
  'example.com/a',
])('prevents invalid or private URLs %s', (url) => {
  expect(productCostsErrors({ ...original, url }).url).toBeTruthy();
});
it('accepts a full reference and default override boundaries', () => {
  expect(
    Object.values(
      productCostsErrors({
        ...original,
        url: 'https://tienda.example/item',
        freight: '0',
        logistics: '0',
        margin: '500,00',
      }),
    ).some(Boolean),
  ).toBe(false);
  expect(productCostsErrors({ ...original, margin: '500,01' }).margin).toBeTruthy();
});
