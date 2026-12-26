import type { ProductCard } from '@kora/api';
import { storeDisplayName } from './store-presentation';
import { canSuggest, catalogTerms, suggestedCategory } from './search-suggestions';
import { encodeProductId } from './product-link';

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
type Match = Pick<ProductCard, 'id' | 'title' | 'slug' | 'is_demo' | 'category_name' | 'category_slug' | 'store_id' | 'store_name' | 'availability'> &
  Partial<Pick<ProductCard, 'moderation_status' | 'store_status'>>;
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
    const rows = await read({ query: catalogTerms(query), limit: 6 });
    const visible = rows.filter(p => !p.is_demo && p.title?.trim() && p.slug &&
      (p.moderation_status === undefined || p.moderation_status === 'published') &&
      (p.store_status === undefined || p.store_status === 'active')).slice(0, 6);
    const category = visible.map(p => suggestedCategory(query, p.category_name, p.category_slug)).find(Boolean);
    return Response.json(visible.map(({ title, slug, id, store_id, store_name, availability }, i) => ({
      title, slug, code: encodeProductId(id) ?? undefined, category: i === 0 ? category : undefined,
      seller: store_name?.trim() ? storeDisplayName({ id: store_id, name: store_name.trim() }) : undefined,
      // Available stock depends on the variant. Do not promise it from a search preview.
      mode: availability === 'available' ? undefined : availability,
    })), { headers });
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
