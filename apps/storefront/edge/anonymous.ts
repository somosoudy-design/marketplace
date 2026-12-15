import { referenceRateResponse, suggestionsResponse } from '../src/lib/public-endpoints';
import { sitemapResponse } from '../src/lib/site-index';

import { anonymousConfig, type PublicConfig } from './config';

export async function publicEndpoint(request: Request, path: string, config: PublicConfig, send = fetch) {
  const read = request.method === 'GET' || request.method === 'HEAD';
  const rate = read && path === '/api/reference-rate';
  const suggestions = request.method === 'POST' && path === '/api/suggestions';
  const sitemap = read && path === '/sitemap.xml';
  if (!(rate || suggestions || sitemap) || request.headers.has('next-action')) return null;
  const endpoint = anonymousConfig(config);
  if (!endpoint) return null;
  const { base, key, bearer } = endpoint;
  const headers = new Headers({ apikey: key, 'Content-Type': 'application/json', Accept: 'application/json' });
  if (bearer) headers.set('Authorization', 'Bearer ' + key);
  async function load<T>(resource: string, body?: object): Promise<T> {
    const response = await send(base + resource, {
      // This project's Workers compatibility date predates redirect: "error".
      // Manual + response.ok below rejects every redirect without following it.
      method: body ? 'POST' : 'GET', headers, redirect: 'manual',
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store', signal: request.signal,
    });
    if (!response.ok) throw new Error('Error de lectura pública');
    return await response.json() as T;
  }
  if (rate) return referenceRateResponse(pair => load('rpc/rate_status', { p_pair: pair }));
  if (suggestions) return suggestionsResponse(request, ({ query, limit }) =>
    load('rpc/search_products?select=id,title,slug,is_demo,category_name,category_slug,availability,store_id,store_name', { p_query: query, p_limit: limit }));
  return sitemapResponse(({ limit, offset, sort }) =>
    load('rpc/search_products?select=id,slug,category_id,store_id,store_slug,is_demo,moderation_status,store_status',
      { p_limit: limit, p_offset: offset, p_sort: sort }),
    () => load('categories?select=id,slug,parent_id&active=eq.true&order=sort.asc'));
}
