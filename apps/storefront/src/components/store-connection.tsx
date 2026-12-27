'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

function listen(update: () => void) {
  window.addEventListener('offline', update);
  window.addEventListener('online', update);
  return () => {
    window.removeEventListener('offline', update);
    window.removeEventListener('online', update);
  };
}

async function install() {
  if (process.env.NODE_ENV !== 'production' || !window.isSecureContext || !navigator.serviceWorker) return;
  const current = await navigator.serviceWorker.getRegistration('/');
  const url = new URL('/mayami-sw.js', location.origin);
  if ([current?.active, current?.installing, current?.waiting].some(w => w && w.scriptURL !== url.href)) return;
  await navigator.serviceWorker.register(url.href, { scope: '/', updateViaCache: 'none' });
}

/** There is no replay queue. Keep the current page visible during a network change. */
export function StoreConnection({ pathname }: { pathname: string }) {
  const online = useSyncExternalStore(listen, () => navigator.onLine !== false, () => true);
  const catalog = pathname === '/' || pathname === '/buscar' || pathname.startsWith('/p/') || pathname.startsWith('/tienda/');
  useEffect(() => {
    if (online && catalog) void install().catch(() => { /* A browser may disable storage. */ });
  }, [online, catalog]);
  return catalog && !online ? (
    <div className="store-offline" role="status">
      <WifiOff size={17} aria-hidden="true" />
      <span>Sin conexión. Revisa los precios al volver.</span>
    </div>
  ) : null;
}
