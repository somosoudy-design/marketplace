// Navigation rescue only. No Cache Storage, background sync, API calls,
// private data, templated request URLs or checkout operations.
const pages = new Set(['/', '/buscar', '/favoritos', '/carrito', '/pedidos', '/contacto', '/devoluciones', '/privacidad', '/terminos']);
const parameters = new Set(['q', 'category', 'sort', 'availability', 'min', 'max', 'page', 'store', 'collection', 'vista', 'v', 'variant']);

function storefrontPage(request) {
  if (request.mode !== 'navigate' || request.method !== 'GET' || request.destination !== 'document') return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  for (const key of url.searchParams.keys()) if (!parameters.has(key)) return false;
  return pages.has(url.pathname) || /^\/(?:p\/(?:i\/)?|tienda\/)[a-zA-Z0-9_-]+$/.test(url.pathname);
}

const unavailable = `<!doctype html>
<html lang="es-VE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#5700d9">
<meta name="robots" content="noindex,nofollow">
<title>Sin conexión · MAYAMI</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#f8f7fc;color:#211930}
  main{display:flex;flex-direction:column;align-items:center;justify-content:center;
    min-height:100vh;min-height:100svh;padding:calc(20px + env(safe-area-inset-top)) 22px calc(20px + env(safe-area-inset-bottom));text-align:center}
  .brand{width:132px;line-height:0;margin-bottom:clamp(30px,9vh,78px)}
  .signal{display:grid;place-items:center;width:76px;height:76px;border-radius:26px;color:#5931c3;background:#ebe5ff}
  h1{font-size:clamp(26px,6vw,32px);line-height:1.2;letter-spacing:-.04em;margin:22px 0 10px}
  p{font-size:16px;color:#564f65;max-width:34ch;margin:0;text-wrap:pretty}
  a{display:inline-flex;justify-content:center;align-items:center;gap:8px;margin:26px 0 12px;background:#6131db;
    color:#fff;border-radius:14px;padding:12px 20px;min-height:50px;width:min(100%,286px);font-weight:650;text-decoration:none}
  a:focus-visible{outline:3px solid #885aff;outline-offset:4px}
  a:active{background:#451faa}
  @media(prefers-color-scheme:dark){
    body{background:#111018;color:#f6f4ff}
    .brand g{fill:#fff}
    p{color:#c7c3d4}
    .signal{background:#2c214e;color:#c7b1ff}
  }
  @media(max-height:430px){.brand{margin-bottom:14px}.signal{display:none}h1{margin-top:10px}a{margin:16px 0 0}}
</style>
</head>
<body>
<main>
  <div class="brand"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1476 280" role="img" aria-label="MAYAMI"><title>MAYAMI - logotipo Arco comun</title><g fill="#6D42E8" fill-rule="evenodd"><path d="M0 0 H62 L150 116 L238 0 H300 V280 H238 C238 236 198 204 150 204 C102 204 62 236 62 280 H0 Z M62 88 L123 166 C101 169 82 176 62 188 Z M238 88 V188 C218 176 199 169 177 166 Z" transform="translate(0 0)"/><path d="M100 0 H182 L282 280 H216 C210 234 182 202 141 202 C100 202 72 234 66 280 H0 Z M141 58 L185 157 C170 151 155 148 141 148 C127 148 112 151 97 157 Z" transform="translate(318 0)"/><path d="M0 0 H79 L130 65 C136 73 146 73 152 65 L203 0 H282 L190 120 C180 134 179 147 179 165 V280 H103 V165 C103 147 102 134 92 120 Z" transform="translate(550 0)"/><path d="M100 0 H182 L282 280 H216 C210 234 182 202 141 202 C100 202 72 234 66 280 H0 Z M141 58 L185 157 C170 151 155 148 141 148 C127 148 112 151 97 157 Z" transform="translate(782 0)"/><path d="M0 0 H62 L150 116 L238 0 H300 V280 H238 C238 236 198 204 150 204 C102 204 62 236 62 280 H0 Z M62 88 L123 166 C101 169 82 176 62 188 Z M238 88 V188 C218 176 199 169 177 166 Z" transform="translate(1082 0)"/><path d="M0 0 H62 V280 H0 Z" transform="translate(1414 0)"/></g></svg></div>
  <div class="signal" aria-hidden="true">
    <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
      <path d="M3 3l18 18M8 5a16 16 0 0 1 14 3M2 8q1.3-1.1 2.9-1.8M5 12a11 11 0 0 1 4-2.1M13 9.5a11 11 0 0 1 6 2.5M8.5 15.5a5.6 5.6 0 0 1 7 0M12 20h.01"/>
    </svg>
  </div>
  <h1>No pudimos conectar</h1>
  <p>Revisa el wifi o los datos móviles. Al volver a intentarlo, se abrirá esta misma página.</p>
  <a href="">
    <svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4v6h6M3.5 9A9 9 0 1 1 4 16"/></svg>
    Volver a intentar
  </a>
</main>
</body>
</html>`;

// Control the initial catalog tab as soon as registration succeeds. Let updates
// follow the browser's normal lifecycle without forcing a refresh.
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (!storefrontPage(event.request)) return;
  // Preserve the server response (including redirects, errors and headers).
  // A disconnected browser receives only this fixed, self-contained document.
  event.respondWith(fetch(event.request).catch(() => new Response(unavailable, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; style-src 'unsafe-inline'",
    },
  })));
});
