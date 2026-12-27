// Only the public, build-time skeleton is eligible. No cart, session, account
// information or prices are ever placed in this directory at request time.
const publicPages = ['contacto', 'devoluciones', 'privacidad', 'terminos'];
const privatePages = ['cuenta', 'cuenta/preferencias', 'carrito', 'checkout', 'direcciones', 'favoritos', 'notificaciones',
  'pedidos', 'recuperar', 'registro', 'eliminar-cuenta'];
export const shellPages = [...publicPages, ...privatePages];
export const assetPath = (build, page, rsc) => '/_mayami/' + build + '/' + page + (rsc ? '.rsc.txt' : '.html.txt');

export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export async function staticPage(request, url, assets, build) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const page = url.pathname.slice(1);
  if (!shellPages.includes(page) || !assets || !build) return null;
  const h = request.headers;
  if (['authorization', 'next-action', 'next-router-segment-prefetch', 'range', 'x-prerender-revalidate']
    .some(name => h.has(name)) || h.get('cookie')?.includes('__prerender_bypass')) return null;
  if (h.has('rsc') && h.get('rsc') !== '1') return null;
  const rsc = h.get('rsc') === '1';
  // No forwarded credentials, query or router state. These are the same immutable
  // HTML and full flight documents Next emitted for this exact build.
  const target = new URL(assetPath(build, page, rsc), url.origin);
  const response = await assets.fetch(new Request(target));
  if (response.status !== 200) return null;
  const headers = new Headers({
    ...securityHeaders,
    'Content-Type': rsc ? 'text/x-component' : 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-cache, no-store, must-revalidate',
    'Vary': 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Accept-Encoding',
    'X-Nextjs-Prerender': '1',
  });
  if (privatePages.includes(page)) headers.set('X-Robots-Tag', 'noindex, nofollow');
  return new Response(request.method === 'HEAD' ? null : response.body, { headers });
}
