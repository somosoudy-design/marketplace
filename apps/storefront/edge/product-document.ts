/** Public, canonical product documents only. An artifact is never a fallback.
 * Match the complete, current anonymous responses before opening it. */
type Endpoint = { base: string; key: string; bearer: boolean };
type AssetReader = { fetch: (request: Request) => Promise<Response> };
type Read = { url: string; body: string; take: () => Response };
type ProductDocument = {
  id: string;
  detail: string;
  ids: string[];
  related: string | null;
  html: string;
};
type ProductIndex = Readonly<Record<string, ProductDocument>>;

const HEX = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const requestState = ['authorization', 'cookie', 'range', 'next-action', 'rsc', 'next-url', 'x-prerender-revalidate',
  'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch', 'x-middleware-prefetch'];

export function productDocument(request: Request, url: URL, records: ProductIndex) {
  if ((request.method !== 'GET' && request.method !== 'HEAD') || url.search) return;
  const code = /^\/p\/i\/([A-Za-z0-9_-]{22})$/.exec(url.pathname)?.[1];
  if (!code || !Object.hasOwn(records, code) || requestState.some(key => request.headers.has(key))) return;
  const item = records[code];
  if (!item || !uuid.test(item.id) || !HEX.test(item.detail) || !HEX.test(item.html) ||
    !Array.isArray(item.ids) || item.ids.length > 6 || item.ids.some(id => !uuid.test(id)) ||
    (item.ids.length ? !item.related || !HEX.test(item.related) : item.related !== null)) return;
  return item;
}

async function digest(data: ArrayBuffer) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  let value = '';
  for (const b of bytes) value += b.toString(16).padStart(2, '0');
  return value;
}

/** Any missing, discarded, modified or unverified input goes to normal rendering.
 * Keep just one copy of each *current* response for the anonymous reader there.
 * This first attempt counts against the ordinary reader's retry budget. */
export async function checkProductDocument(
  request: Request, item: ProductDocument, api: Endpoint, assets: AssetReader,
  build: string, security: Record<string, string>, send: typeof fetch = fetch,
): Promise<{ response?: Response; reads: Read[] }> {
  const reads: Read[] = [];
  if (!assets || !/^[A-Za-z0-9_-]{1,90}$/.test(build)) return { reads };
  const headers = new Headers({ apikey: api.key, 'Content-Type': 'application/json', Accept: 'application/json' });
  if (api.bearer) headers.set('Authorization', 'Bearer ' + api.key);
  async function confirm(rpc: string, body: string, expected: string) {
    const url = api.base + 'rpc/' + rpc;
    const timer = new AbortController();
    const timeout = setTimeout(() => timer.abort(), 3600);
    try {
      const response = await send(url, {
        headers, method: 'POST', body, redirect: 'manual', cache: 'no-store',
        signal: AbortSignal.any([request.signal, timer.signal]),
      });
      const type = response.headers.get('content-type') ?? '';
      const bytes = await response.arrayBuffer();
      const { status } = response;
      reads.push({ url, body, take: () => new Response([204, 205, 304].includes(status) ? null : bytes,
        { status, headers: { 'Content-Type': type } }) });
      return status === 200 && /^application\/json\b/i.test(type) && bytes.byteLength <= 1_500_000 &&
        await digest(bytes) === expected;
    } catch {
      reads.push({ url, body, take: () => { throw new TypeError('Catalog read failed'); } });
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }
  if (!await confirm('product_detail_commercial', JSON.stringify({ p_id: item.id }), item.detail)) return { reads };
  if (item.related && !await confirm('catalog_metadata', JSON.stringify({ p_ids: item.ids, p_condition: null }), item.related))
    return { reads };

  try {
    const path = '/_mayami/products/' + build + '/' + item.html + '.txt';
    const artifact = await assets.fetch(new Request(new URL(path, request.url), { redirect: 'manual' }));
    if (artifact.status !== 200) return { reads };
    const html = await artifact.arrayBuffer();
    if (html.byteLength > 2_000_000 || await digest(html) !== item.html) return { reads };
    const out = new Headers({
      ...security,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-cache, no-store, must-revalidate',
      Vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Accept-Encoding',
      'Server-Timing': 'product-verified',
    });
    return { response: new Response(request.method === 'HEAD' ? null : html, { headers: out }), reads: [] };
  } catch {
    return { reads };
  }
}
