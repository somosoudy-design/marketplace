// Only used by the anonymous server client. The POST routes below are stable
// read functions. Neither a browser session nor an arbitrary RPC can opt in.
const tables = new Set(['categories', 'product_cards', 'stores', 'collections', 'collection_products']);
const functions = new Set(['home_feed', 'search_products', 'catalog_metadata', 'product_detail_commercial']);
const temporary = new Set([408, 502, 503, 504, 520, 522, 524]);

function repeatable(origin: string, input: RequestInfo | URL, init?: RequestInit) {
  if (typeof input !== 'string' && !(input instanceof URL)) return false;
  const url = new URL(input);
  if (url.origin !== origin || url.username || url.password) return false;
  const route = /^\/rest\/v1\/(rpc\/)?([a-z_]+)$/.exec(url.pathname);
  if (!route) return false;
  const method = init?.method?.toUpperCase() ?? 'GET';
  if (!route[1]) return method === 'GET' && init?.body == null && tables.has(route[2]!);
  return method === 'POST' && (init?.body == null || typeof init.body === 'string') && functions.has(route[2]!);
}

/** One short retry per public read, at most two per render. No stale prices,
 * extra retries on rate limits, or waiting indefinitely for response headers. */
export function catalogFetch(base: string, send: typeof fetch = fetch): typeof fetch {
  const { origin } = new URL(base);
  let left = 2;
  return async (input, init) => {
    const options = { ...init, cache: 'no-store' as const };
    if (!repeatable(origin, input, init)) return send(input, options);
    const { signal } = options;
    const attempt = async (ms: number) => {
      signal?.throwIfAborted();
      const timeout = new AbortController();
      const timer = setTimeout(() => timeout.abort(), ms);
      try {
        return await send(input, {
          ...options,
          signal: signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal,
        });
      } catch (error) {
        if (timeout.signal.aborted && !signal?.aborted) throw new TypeError('Catalog read timed out');
        throw error;
      } finally {
        clearTimeout(timer);
      }
    };
    try {
      const response = await attempt(3600);
      if (!left || signal?.aborted || !temporary.has(response.status)) return response;
      void response.body?.cancel().catch(() => {});
    } catch (error) {
      if (!left || signal?.aborted || !(error instanceof TypeError)) throw error;
    }
    left--;
    await new Promise(resolve => setTimeout(resolve, 140));
    return attempt(2200);
  };
}
