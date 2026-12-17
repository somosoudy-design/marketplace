import { publicApi } from '@/lib/server';
import { sitemapResponse } from '@/lib/site-index';

export const dynamic = 'force-dynamic';

export async function GET() {
  return sitemapResponse(args => publicApi().catalog.search(args), () => publicApi().catalog.categories());
}
