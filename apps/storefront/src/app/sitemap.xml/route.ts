import { publicApi } from '@/lib/server';
import { sitemapPaths, sitemapXml } from '@/lib/site-index';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { catalog } = publicApi();
    const paths = await sitemapPaths(catalog.search, await catalog.categories());
    return new Response(sitemapXml(paths), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-if-error=86400',
      },
    });
  } catch {
    return new Response('Catálogo temporalmente no disponible', {
      status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '300' },
    });
  }
}
