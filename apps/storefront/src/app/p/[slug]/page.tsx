import '@/components/product-detail.css';
import { permanentRedirect } from 'next/navigation';
import { publicProduct, publicProductMatches } from '@/lib/server';
import { canonicalLegacyPath } from '@/lib/site-index';
import { productMetadata, renderProduct, type ProductQuery } from '../product-page';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<ProductQuery> };

export async function generateMetadata({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  return productMetadata(() => publicProduct(slug), query);
}

export default async function Product({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const product = await publicProduct(slug).catch(() => null);
  if (product && product.slug === slug) {
    const target = canonicalLegacyPath(product, await publicProductMatches(slug), query);
    if (target) permanentRedirect(target);
  }
  return renderProduct(() => publicProduct(slug), '/p/' + encodeURIComponent(slug), query);
}
