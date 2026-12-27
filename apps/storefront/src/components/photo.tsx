'use client';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ImageOff } from 'lucide-react';
import { imageUrl } from '@/lib/photos';
import { publicImageUrl } from '@kora/api';
import { env } from '@/lib/env';
export function ProductPhoto({
  id,
  path,
  demo,
  title,
  variant,
  priority = false,
  active = false,
  exact = false,
  compactArt,
  alphaMask,
}: {
  id: string;
  path: string | null;
  demo: boolean;
  title: string;
  variant?: string;
  priority?: boolean;
  /** A failed slide may retry once when the shopper returns to it. */
  active?: boolean;
  exact?: boolean;
  /** A local decorative icon instead of a full catalog image for a small navigation tile. */
  compactArt?: ReactNode;
  /** Navigation-only alpha matte; the original image RGB/source remain unchanged. */
  alphaMask?: string;
}) {
  const src = exact ? publicImageUrl(env.url, 'catalog', path) : imageUrl(id, path, demo, variant);
  // A different product/variant/photo is a new load attempt, including A → B → A.
  const photo = <PhotoContent key={JSON.stringify([id, path, variant, exact, src])}
    src={src} title={title} priority={priority} alphaMask={alphaMask} active={active} fallback={compactArt} />;
  return compactArt ? <NavigationArt icon={compactArt}>{photo}</NavigationArt> : photo;
}

// Render the same lightweight mark on the server and on narrow screens. In particular, a
// 44 px navigation target should never start an original photo or matte download on a phone.
const wide = '(min-width: 861px)';
const desktopPhotos = () => window.matchMedia(wide).matches &&
  !window.matchMedia('(prefers-reduced-data: reduce)').matches;
function subscribeNavigation(notify: () => void) {
  const queries = [window.matchMedia(wide), window.matchMedia('(prefers-reduced-data: reduce)')];
  queries.forEach(q => q.addEventListener('change', notify));
  return () => queries.forEach(q => q.removeEventListener('change', notify));
}
function NavigationArt({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  const showOriginal = useSyncExternalStore(subscribeNavigation, desktopPhotos, () => false);
  return showOriginal ? children : icon;
}

// WebKit can keep a failed image in the document after a connection loss.
// Only our public catalog files have an alternate cache key. Keep the same
// object, avoid unique URLs, and never touch signed or external links.
function onReconnect(src: string) {
  const catalog = env.url.replace(/\/$/, '') + '/storage/v1/object/public/catalog/';
  if (/[?#]/.test(src) || !(src.startsWith(catalog) || /^\/catalog\/[a-f0-9]{24}\.(?:webp|png|jpg)$/.test(src))) return src;
  return src + '?reintento=1';
}

function PhotoContent({ src, title, priority, alphaMask, active, fallback }: {
  fallback?: ReactNode;
  src: string | null;
  title: string;
  priority: boolean;
  active: boolean;
  alphaMask?: string;
}) {
  const [loadState, setLoadState] = useState<{ offline: boolean } | 'retry' | null>(null);
  const failed = loadState === 'retry' ? null : loadState;
  const previouslyActive = useRef(active);
  useEffect(() => {
    const reopened = active && !previouslyActive.current;
    previouslyActive.current = active;
    if (!reopened || !failed || !src) return;
    let mounted = true;
    queueMicrotask(() => { if (mounted) setLoadState(null); });
    return () => { mounted = false; };
  }, [active, failed, src]);
  // Only a genuine reconnection retries a failed source. Repeated online events
  // or a permanent 404 must not create a request loop or change its identity.
  useEffect(() => {
    if (!failed || !src) return;
    let active = true;
    let wasOffline = failed.offline || !window.navigator.onLine;
    const offline = () => { wasOffline = true; };
    const online = () => {
      if (active && wasOffline && window.navigator.onLine) {
        wasOffline = false;
        setLoadState(failed.offline ? 'retry' : null);
      }
    };
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    // The browser may reconnect after onError but before this passive effect.
    // Preserve the captured offline state and reconcile once, after subscribing.
    if (wasOffline && window.navigator.onLine) queueMicrotask(online);
    return () => {
      active = false;
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
    };
  }, [failed, src]);
  const [readyMask, setReadyMask] = useState<string | null>(null);
  useEffect(() => {
    if (!alphaMask) return;
    let active = true;
    const probe = new window.Image();
    probe.onload = () => { if (active) setReadyMask(alphaMask); };
    // If the optional matte fails, retain the original image and its existing fallback.
    probe.src = alphaMask;
    return () => { active = false; probe.onload = null; };
  }, [alphaMask]);
  if (fallback && (!src || failed)) return fallback;
  return (
    <div className="product-photo">
      {src && !failed ? (
        <img src={loadState === 'retry' ? onReconnect(src) : src} alt={title} decoding="async" fetchPriority={fallback ? 'low' : 'auto'} loading={priority ? 'eager' : 'lazy'} onError={() => setLoadState({ offline: !window.navigator.onLine })}
          onLoad={event => event.currentTarget.removeAttribute('data-photo-pending')}
          ref={node => {
            // Only mark an unresolved image after hydration. A no-script page
            // always displays the browser's own image or alternative text.
            node?.toggleAttribute?.('data-photo-pending', !node.complete);
            // The SSR image may already have failed before React attaches onError.
            if (node?.complete && node.naturalWidth === 0) setLoadState({ offline: !window.navigator.onLine });
          }}
          style={alphaMask && readyMask === alphaMask ? {
            maskImage: `url("${alphaMask}")`, maskMode: 'alpha', maskSize: '100% 100%', maskRepeat: 'no-repeat',
            WebkitMaskImage: `url("${alphaMask}")`, WebkitMaskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat',
          } : undefined} />
      ) : (
        <span className="photo-missing">
          <ImageOff size={23} aria-hidden="true" />
          {failed?.offline ? 'Sin conexión' : 'Imagen no disponible'}
        </span>
      )}
    </div>
  );
}
