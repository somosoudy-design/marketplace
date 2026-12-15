import type { ProductCard } from '@kora/api';
import { canSuggest } from './search-suggestions';
import { encodeProductId } from './product-link';

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
type Match = Pick<ProductCard, 'id' | 'title' | 'slug' | 'is_demo'>;
type ReadSuggestions = (args: { query: string; limit: number }) => Promise<Match[]>;
type ReadRate = (pair: string) => Promise<{ available: boolean; source?: string | null; rate?: unknown }>;

export async function suggestionsResponse(request: Request, read: ReadSuggestions) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      Number(request.headers.get('content-length')) > 1024) {
    return Response.json([], { status: 400, headers });
  }
  const body = await request.json().catch(() => null);
  const query = typeof body?.term === 'string' ? body.term.trim() : '';
  if (!canSuggest(query)) return Response.json([], { status: 400, headers });
  try {
    const rows = await read({ query, limit: 6 });
    return Response.json(rows.filter(p => !p.is_demo).map(({ title, slug, id }) =>
      ({ title, slug, code: encodeProductId(id) ?? undefined })), { headers });
  } catch {
    return Response.json([], { status: 503, headers });
  }
}

// Display only. Checkout always obtains its own server quote.
export async function referenceRateResponse(read: ReadRate) {
  try {
    const status = await read('USD/VES');
    const value = status.available ? Number(status.rate) : 0;
    const rate = status.available && status.source !== 'demo' && Number.isFinite(value) && value > 0 ? value : null;
    return Response.json({ rate }, { headers });
  } catch {
    return Response.json({ rate: null }, { status: 503, headers });
  }
}
