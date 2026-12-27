import { formatOfferPrice } from '@kora/core';
export const money = (value: number) => formatOfferPrice(value);
import { brand as sharedBrand } from '../../../../config/brand-presentation';
export const brand = Object.assign({}, sharedBrand, {
  name: sharedBrand.name.toUpperCase(),
  shortName: sharedBrand.shortName.toUpperCase(),
});
