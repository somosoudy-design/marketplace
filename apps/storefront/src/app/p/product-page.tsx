import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { publicImageUrl, type ProductCard, type ProductDetail as PublicProduct } from '@kora/api';
import { resolveProductSelection, variantDisplayTitle } from '@kora/core';
import { publicApi, publicCatalogMetadata } from '@/lib/server';
import { alternativeLink, matchingOffers, needsAlternative, recommendationCandidates, buyableRecommendations } from '@/lib/product-alternative';
import { ProductDetail } from '@/components/product-detail';
import { Failure } from '@/components/catalog-failure';
import { catalogText } from '@/lib/photos';
import { storeDisplayName } from '@/lib/store-presentation';
import { env } from '@/lib/env';
import { reviewedSelectionInput } from '@/lib/catalog-selection';
import { productSharePath, requestedProductVariant } from '@/lib/product-link';
import { indexableProduct } from '@/lib/site-index';
import { jsonLd, productGraph } from '@/lib/structured-data';
import { availabilityNote, productIntro, productSnippet } from '@/lib/catalog-copy';

export type ProductQuery = { variant?: string | string[]; v?: string | string[] };
type LoadProduct = () => Promise<PublicProduct | null>;

export async function productMetadata(load: LoadProduct, query: ProductQuery): Promise<Metadata> {
  try {
    const p = await load();
    if (!p) return { title: 'Producto no encontrado', robots: { index: false } };
    const title = catalogText(p.title, p.is_demo, p.id) || p.title;
    const requested = requestedProductVariant(query.variant, query.v);
    const metadata = p.catalog_metadata;
    const selection = metadata && resolveProductSelection(reviewedSelectionInput(p, metadata), requested);
    const variant = requested && metadata?.variants.find(option => option.active && option.variant_id === requested);
    const option = variant && variantDisplayTitle(variant.title, variant.options);
    const shareTitle = option ? `${title} · ${option}` : title;
    const status = availabilityNote(p.availability);
    const description = catalogText(productSnippet(p, storeDisplayName(p.store)), p.is_demo, p.id) || title;
    const image = selection?.variant?.active
      ? selection.mediaState === 'unclassified' ? metadata?.general_images?.[0] : selection.cover
      : undefined;
    const imageUrl = publicImageUrl(env.url, 'catalog', image?.path);
    const images = imageUrl?.startsWith('https://') ? [{ url: imageUrl, alt: shareTitle }] : undefined;
    const canonical = productSharePath(p.slug, undefined, p.id);
    return {
      title: status ? status + ' · ' + title : title,
      description,
      robots: !indexableProduct(p) || !metadata || (requested !== undefined && !variant)
        ? { index: false, follow: true }
        : { index: true, follow: true, 'max-image-preview': 'large' },
      alternates: { canonical },
      openGraph: {
        type: 'website',
        siteName: 'MAYAMI',
        locale: 'es_VE',
        title: shareTitle,
        description,
        url: variant ? productSharePath(p.slug, variant.variant_id, p.id) : canonical,
        images,
      },
      twitter: { card: images ? 'summary_large_image' : 'summary', title: shareTitle, description, images },
    };
  } catch {
    return { title: 'Producto', robots: { index: false } };
  }
}

export async function renderProduct(load: LoadProduct, href: string, query: ProductQuery) {
  let product;
  try {
    product = await load();
  } catch {
    return <Failure href={href} message="No pudimos cargar el producto." />;
  }
  if (!product) notFound();
  if (!product.catalog_metadata) return <Failure href={href} message="No pudimos cargar las opciones del producto." />;
  const candidates = recommendationCandidates(product);
  const relatedIds = candidates.map(p => p.id);
  const related = publicCatalogMetadata(relatedIds).catch(() => ({}));
  let matches: ProductCard[] = [];
  let recoveryMetadata: Awaited<ReturnType<typeof publicCatalogMetadata>> = {};
  if (needsAlternative(product)) {
    try {
      const rows = await publicApi().catalog.search({ query: product.title, store: product.store_slug, limit: 6 });
      matches = matchingOffers(product, rows);
      if (matches.length) recoveryMetadata = await publicCatalogMetadata(matches.map(row => row.id));
    } catch {
      // An optional recommendation cannot block a product page.
    }
  }
  const metadata: Awaited<ReturnType<typeof publicCatalogMetadata>> = await related;
  const suggestions = buyableRecommendations(candidates, metadata);
  const relatedMetadata = Object.fromEntries(suggestions.map(row => [row.id, metadata[row.id]!]));
  const alternative = alternativeLink(product, matches, recoveryMetadata);
  const requested = requestedProductVariant(query.variant, query.v);
  const graph = requested === undefined || product.catalog_metadata.variants.some(v => v.active && v.variant_id === requested)
    ? productGraph(product, env.url) : null;
  return <>
    {graph && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(graph) }} />}
    <ProductDetail routePath={href} product={{ ...product, related: suggestions, subtitle: productIntro(product) }} metadata={product.catalog_metadata}
      relatedMetadata={relatedMetadata} initialVariantId={requested} alternative={alternative} />
  </>;
}
