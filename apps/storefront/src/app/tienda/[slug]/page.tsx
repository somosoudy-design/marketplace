import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { publicImageUrl } from '@kora/api';
import { MAYAMI_STORE_ID, publicStorePath, publicStoreSlug } from '@kora/core';
import { publicStore } from '@/lib/server';
import { listingMetadata } from '@/lib/catalog-seo';
import { storeSnippet } from '@/lib/catalog-copy';
import { env } from '@/lib/env';
import { storeDisplayName } from '@/lib/store-presentation';
import { Failure } from '@/components/catalog-failure';
import CatalogResults, { catalogHref, storeQueryParams, type CatalogQuery } from '../../buscar/catalog-results';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<CatalogQuery> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const store = await publicStore(slug);
    if (!store || store.status !== 'active') return { title: 'Tienda no disponible', robots: { index: false } };
    const name = storeDisplayName(store);
    const query = await searchParams;
    const listing = await listingMetadata(query, store);
    const title = `Tienda ${name}` + (listing.alternates && Number(query.page) > 1 ? ' · Página ' + query.page : '');
    const description = storeSnippet(name, store.tagline, store.description);
    const canonical = listing.alternates?.canonical?.toString();
    const logo = store.id === MAYAMI_STORE_ID && (!store.logo_path || store.logo_path === 'demo/kora-logo.webp')
      ? '/brand/pwa/icon-512.png' : publicImageUrl(env.url, 'stores', store.logo_path);
    const images = logo?.startsWith('https://') || logo === '/brand/pwa/icon-512.png'
      ? [{ url: logo, alt: name }]
      : Array.isArray(listing.openGraph?.images) && listing.openGraph.images.length
        ? listing.openGraph.images : [{ url: '/brand/pwa/icon-512.png', alt: 'MAYAMI' }];
    return {
      title: store.id === MAYAMI_STORE_ID ? { absolute: title } : title, description,
      alternates: listing.alternates, robots: listing.robots,
      openGraph: { type: 'website', siteName: 'MAYAMI', locale: 'es_VE', title, description, url: canonical, images },
      twitter: { card: 'summary', title, description, images },
    };
  } catch { return { title: 'Tienda', robots: { index: false } }; }
}

export default async function StorePage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  let store;
  try { store = await publicStore(slug); }
  catch { return <Failure href={'/tienda/' + encodeURIComponent(slug)} message="No pudimos cargar esta tienda." />; }
  if (!store || store.status !== 'active') notFound();
  if (slug !== publicStoreSlug(store) || query.store !== undefined) {
    permanentRedirect(catalogHref(publicStorePath(store), storeQueryParams(query)));
  }
  return CatalogResults({ query, profile: store });
}
