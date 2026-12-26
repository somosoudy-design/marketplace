import type { Metadata } from 'next';
import { Suspense } from 'react';
import LoadingCatalog from './catalog-loading';
import { permanentRedirect } from 'next/navigation';
import { isOfficialStoreAlias, MAYAMI_STORE_ID, publicStorePath } from '@kora/core';
import { publicStore } from '@/lib/server';
import { listingMetadata } from '@/lib/catalog-seo';
import { Failure } from '@/components/states';
import CatalogResults, { catalogHref, storeQueryParams, type CatalogQuery } from './catalog-results';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const params = await searchParams;
  return listingMetadata(params).catch(() => ({ title: 'Catálogo', robots: { index: false } }));
}
export default async function Search({ searchParams }: { searchParams: Promise<CatalogQuery> }) {
  const query = await searchParams;
  if (typeof query.store === 'string' && query.store.trim()) {
    let store;
    try { store = await publicStore(query.store); }
    catch { return <Failure href="/buscar" message="No pudimos cargar esta tienda." />; }
    if (store?.status === 'active' && (store.slug === query.store ||
      (store.id === MAYAMI_STORE_ID && isOfficialStoreAlias(query.store)))) {
      permanentRedirect(catalogHref(publicStorePath(store), storeQueryParams(query)));
    }
  }
  // Resolve store redirects before the loading boundary can send a 200 response.
  return <Suspense key={JSON.stringify(query)} fallback={<LoadingCatalog />}>
    <CatalogResults query={query} />
  </Suspense>;
}
