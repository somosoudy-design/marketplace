// Shared by the Worker wrapper and server render. The symbol holds no global state.
// Each eligible request receives its own scoped signal, never a header from the caller.
const failure = Symbol.for('mayami.catalog-unavailable');
type CatalogScope = { [failure]?: () => void };

export function unavailableCatalog(env: object) {
  (env as CatalogScope)[failure]?.();
}

function isCatalogDocument(request: Request, path: string) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  if (!/^\/(?:buscar|tienda\/[^/]+|p\/(?:i\/)?[^/]+)?$/.test(path)) return false;
  return !['rsc', 'next-action', 'next-router-prefetch', 'next-router-segment-prefetch', 'range'].some(name =>
    request.headers.has(name),
  );
}

/** Keep the normal response stream, redirects and true 404s intact. No HTML buffering,
 * duplicate catalog query or cached fallback price for a failed document. */
export async function catalogResponse<T extends object>(
  request: Request,
  path: string,
  env: T,
  render: (bindings: T) => Promise<Response>,
) {
  if (!isCatalogDocument(request, path)) return render(env);
  let unavailable = false;
  const response = await render({ ...env, [failure]: () => { unavailable = true; } });
  if (!unavailable || response.status !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type') ?? ''))
    return response;
  const headers = new Headers(response.headers);
  headers.delete('etag');
  headers.delete('last-modified');
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('Retry-After', '60');
  return new Response(request.method === 'HEAD' ? null : response.body, { status: 503, headers });
}
