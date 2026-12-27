import '@/components/product-detail.css';
import { choicePage } from '@kora/api';
import { productSharePath, variantFromShare } from '@kora/core/product-url';
import { ChooseProduct } from '@/components/choose-product';
import { Failure } from '@/components/catalog-failure';
import { permanentRedirect, redirect } from 'next/navigation';
import { publicApi, publicProduct, publicProductMatches } from '@/lib/server';
import { canonicalLegacyPath } from '@/lib/site-index';
import { productMetadata, renderProduct, type ProductQuery } from '../product-page';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<ProductQuery & { pagina?: string }> };

export async function generateMetadata({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const matches = await publicProductMatches(slug).catch(() => null);
  if (matches && matches.length > 1) return { title: 'Elige la tienda', robots: { index: false, follow: true } };
  return productMetadata(() => publicProduct(slug), query);
}

export default async function Product({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const href = '/p/' + encodeURIComponent(slug);
  const matches = await publicProductMatches(slug).catch(() => null);
  if (!matches) return <Failure href={href} message="No pudimos cargar el producto." />;
  if (matches.length > 1) {
    const page = choicePage(query.pagina);
    const variant = variantFromShare(query.variant, query.v);
    const api = publicApi();
    const items = page === 1 ? matches : await api.catalog.productMatchesBySlug(slug, page).catch(() => null);
    if (!items) return <Failure href={href} message="No pudimos consultar las tiendas." />;
    const selected = await api.catalog.productForVariant(items, variant).catch(() => undefined);
    if (selected === undefined) return <Failure href={href} message="No pudimos comprobar la opción." />;
    if (selected) redirect(productSharePath(slug, variant, selected.id));
    return <ChooseProduct items={items} page={page} href={href} variant={variant} />;
  }
  const product = await publicProduct(slug).catch(() => null);
  if (product && product.slug === slug) {
    const target = canonicalLegacyPath(product, matches, query);
    if (target) permanentRedirect(target);
  }
  return renderProduct(() => publicProduct(slug), '/p/' + encodeURIComponent(slug), query);
}
