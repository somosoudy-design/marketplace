import { publicImageUrl, type ProductDetail } from '@kora/api';
import { MAYAMI_STORE_ID, publicStorePath, resolveProductSelection, variantDisplayTitle, variantSwatchLabel } from '@kora/core';
import { printedOption, reviewedSelectionInput } from './catalog-selection';
import { productSharePath } from './product-link';
import { categoryPath, indexableProduct, siteOrigin } from './site-index';
import { storeDisplayName } from './store-presentation';
import { productIntro, publicRating, publishedBrand, publishedColorAxis } from './catalog-copy';

// JSON-LD is embedded in HTML. Seller copy must never close the script element.
export function jsonLd(value: unknown) {
  return JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
}

export function productGraph(p: ProductDetail, mediaOrigin: string) {
  const data = p.catalog_metadata;
  if (!indexableProduct(p) || !data || data.product_id !== p.id) return null;
  const canonical = siteOrigin + productSharePath(p.slug, undefined, p.id);
  const input = reviewedSelectionInput(p, data);
  const seller = {
    '@type': 'Organization', name: storeDisplayName(p.store),
    '@id': p.store_id === MAYAMI_STORE_ID ? siteOrigin + '/#tienda' : undefined,
    url: p.store_slug ? siteOrigin + publicStorePath({ id: p.store_id, slug: p.store_slug }) : undefined,
  };
  const brand = publishedBrand(p);
  const common = {
    name: p.title,
    description: productIntro(p) || p.title,
    brand: brand ? { '@type': 'Brand', name: brand } : undefined,
    category: p.category_name || undefined,
  };
  const variants = data.variants.filter(v => v.active);
  const shades = !!publishedColorAxis(p, variants.length);
  const rating = publicRating(p);
  const aggregateRating = rating ? { '@type': 'AggregateRating', ...rating } : undefined;
  const options = variants.flatMap(v => {
    const selected = resolveProductSelection(input, v.variant_id);
    const price = selected.price_usd;
    if (price == null || !Number.isFinite(price) || price <= 0) return [];
    const photos = selected.mediaState === 'unclassified' ? data.general_images ?? [] : selected.gallery;
    const image = photos.flatMap(photo => {
      const src = publicImageUrl(mediaOrigin, 'catalog', photo.path);
      return src?.startsWith('https://') ? [src] : [];
    });
    if (!image.length) return [];
    const url = variants.length === 1 ? canonical : siteOrigin + productSharePath(p.slug, v.variant_id, p.id);
    const label = variants.length === 1 ? null : variantDisplayTitle(v.title, v.options);
    const facts = printedOption(v, shades);
    const availability = !selected.canBuy ? 'OutOfStock' : p.availability === 'available' ? 'InStock'
      : p.availability === 'reservable' ? 'PreOrder' : 'BackOrder';
    return [{
      '@type': 'Product',
      ...common,
      name: label ? p.title + ' · ' + label : p.title,
      aggregateRating: variants.length === 1 ? aggregateRating : undefined,
      image,
      url,
      sku: v.sku?.trim() || v.variant_id,
      color: facts.ambiguousColor ? undefined : facts.color ?? variantSwatchLabel(v) ?? undefined,
      size: facts.size,
      material: facts.material,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'USD',
        price,
        availability: 'https://schema.org/' + availability,
        itemCondition: data.condition === 'new' ? 'https://schema.org/NewCondition'
          : data.condition === 'refurbished' ? 'https://schema.org/RefurbishedCondition' : undefined,
        seller,
        url,
      },
    }];
  });
  if (!options.length) return null;
  // Group only when every published option can be distinguished by the stated attributes.
  const attributes = (['color', 'size', 'material'] as const).filter(key =>
    options.every(v => v[key]) && new Set(options.map(v => v[key]?.toLowerCase())).size > 1);
  const distinct = new Set(options.map(v => JSON.stringify(attributes.map(key => v[key]?.toLowerCase()))));
  const variesBy = attributes.map(key => 'https://schema.org/' + key);
  const products = options.length > 1 && distinct.size === options.length ? [{
    '@type': 'ProductGroup', ...common, url: canonical, productGroupID: p.id, variesBy, hasVariant: options, aggregateRating,
  }] : options;
  const trail = [{ name: 'Inicio', item: siteOrigin + '/' }];
  if (p.category_slug && p.category_name) {
    trail.push({ name: p.category_name, item: siteOrigin + categoryPath(p.category_slug) });
  }
  trail.push({ name: p.title, item: canonical });
  return {
    '@context': 'https://schema.org',
    '@graph': [...products, {
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((step, i) => ({ '@type': 'ListItem', position: i + 1, ...step })),
    }],
  };
}
