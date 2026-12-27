import { cache } from 'react';
import { catalogFetch } from './public-read';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { reuseCatalogReads } from '../../edge/catalog-replay';
import { resolvePublicStore } from '@kora/core';
import { createApi, createKoraClient } from '@kora/api';
import { env, configured } from './env';
import { catalogMetadataMap } from './catalog-selection';
function publicReader() {
  // In a local Next build or outside Workers, use the regular anonymous path.
  try {
    return reuseCatalogReads(getCloudflareContext().env);
  } catch {
    return fetch;
  }
}

/** One anonymous client within a server render. React isolates requests and
 * route handlers without a render dispatcher receive a fresh client. */
export const publicApi = cache(() => {
  if (!configured) throw new Error('Falta configurar la conexión del sitio.');
  return createApi(
    createKoraClient({
      url: env.url,
      anonKey: env.anon,
      detectSessionInUrl: false,
      retryReads: false,
      storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      fetch: catalogFetch(env.url, publicReader()),
    }),
  );
});

/** React resets this memoization for each server request. No session or persistent catalog cache. */
export const publicProductMatches = cache((slug: string) => publicApi().catalog.productMatchesBySlug(slug));
export const publicProduct = cache(async (slug: string) => {
  const matches = await publicProductMatches(slug);
  return matches.length === 1 ? publicProductById(matches[0]!.id) : null;
});

/** Reviewed, anonymous SSR enrichment; failures propagate instead of hiding an absent RPC. */
export const publicCatalogMetadata = (ids: readonly string[]) => catalogMetadataMap(ids, publicApi().catalog.metadata);

export const publicProductById = cache((id: string) => publicApi().catalog.productCommercial(id));

export const publicStore = cache((slug: string) => resolvePublicStore(slug, publicApi().catalog.store));

// Share one anonymous read between the metadata and the visible listing, only for this request.
export const publicCategories = cache(() => publicApi().catalog.categories());
export const publicListing = cache((category: string, store: string, page: number) =>
  publicApi().catalog.search({ category: category || null, store: store || null, limit: 25, offset: (page - 1) * 24 }));
export const publicCollection = cache((slug: string) => publicApi().catalog.collection(slug));
