import next from './.open-next/worker.js';
import { production } from './.open-next/cloudflare/next-env.mjs';
import { build, publicConfig } from './.open-next/mayami-build.mjs';
import { securityHeaders, staticPage } from './edge/pages.mjs';
import { publicEndpoint } from './edge/anonymous.ts';
import { catalogResponse } from './edge/catalog-response.ts';

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';

const storefront = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const page = await staticPage(request, url, env.ASSETS, build).catch(() => null);
    if (page) return page;
    const api = await publicEndpoint(request, url.pathname,
      publicConfig.NEXT_PUBLIC_SUPABASE_ANON_KEY ? publicConfig : production);
    if (api) {
      const headers = new Headers(api.headers);
      for (const [key, value] of Object.entries(securityHeaders)) headers.set(key, value);
      return new Response(request.method === 'HEAD' ? null : api.body, { status: api.status, headers });
    }
    return catalogResponse(request, url.pathname, env, bindings => next.fetch(request, bindings, ctx));
  },
};

export default storefront;
