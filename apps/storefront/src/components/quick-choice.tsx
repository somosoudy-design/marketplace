'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, RotateCw, X } from 'lucide-react';
import type { ProductDetail } from '@kora/api';
import { browser } from '@/lib/browser';
import { useAccount } from '@/lib/providers';

type Entry = {
  trigger: HTMLAnchorElement;
  href: string;
  title: string;
  source: string;
  id: string;
  store: string;
  variant: string;
  price: number;
  marker?: string;
};
type Loaded = { product: ProductDetail; View: typeof import('./quick-detail').QuickDetail };

/** One enhancement for all grids, including newly loaded recommendations.
 * Without JavaScript every trigger remains a regular variant deep link. */
export function QuickChoice() {
  return <ChoiceForPage key={usePathname()} />;
}

function ChoiceForPage() {
  const [opened, setOpened] = useState<Entry | null>(null);
  useEffect(() => {
    if (typeof HTMLDialogElement === 'undefined' || typeof HTMLDialogElement.prototype.showModal !== 'function') return;
    let last: Entry | null = null;
    function show(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey ||
        event.metaKey ||
        !(event.target instanceof Element)
      )
        return;
      const trigger = event.target.closest<HTMLAnchorElement>('a.quick-trigger[data-quick-product]');
      if (!trigger || trigger.origin !== location.origin || trigger.target || !trigger.pathname.startsWith('/p/'))
        return;
      const { quickProduct: id, quickStore: store, quickVariant: variant, quickPrice } = trigger.dataset;
      const price = Number(quickPrice);
      const title = trigger.closest('.product-card')?.querySelector('.product-link')?.textContent?.trim();
      if (!title || !id || !variant || !store || !(price > 0) || !Number.isFinite(price)) return;
      event.preventDefault();
      const entry: Entry = {
        trigger,
        id,
        store,
        variant,
        price,
        title,
        href: trigger.pathname + trigger.search,
        source: location.href,
      };
      // Keep Back inside the catalog. "Ver ficha" and "Ver carrito" replace
      // this extra entry so Back from the destination returns to the list.
      try {
        const marker = crypto.randomUUID();
        history.pushState({ mayamiChoice: marker }, '', location.href);
        entry.marker = marker;
      } catch {
        /* A restricted browser can still use the close button. */
      }
      last = entry;
      setOpened(entry);
    }
    function restore() {
      if (
        last?.marker &&
        last.trigger.isConnected &&
        location.href === last.source &&
        history.state?.mayamiChoice === last.marker
      ) {
        setOpened(last);
      } else setOpened(null);
    }
    document.addEventListener('click', show);
    window.addEventListener('popstate', restore);
    return () => {
      document.removeEventListener('click', show);
      window.removeEventListener('popstate', restore);
    };
  }, []);
  if (!opened) return null;
  function dismiss() {
    setOpened(null);
    if (opened?.marker && history.state?.mayamiChoice === opened.marker && location.href === opened.source)
      history.back();
  }
  return <QuickSheet item={opened} dismiss={dismiss} leave={() => setOpened(null)} />;
}

function QuickSheet({ item, dismiss, leave }: { item: Entry; dismiss: () => void; leave: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { session } = useAccount();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failure, setFailure] = useState<'offline' | 'unavailable' | 'network' | null>(null);
  const [attempt, setAttempt] = useState(0);
  const replace = !!item.marker;
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => {
      el.close();
      if (item.trigger.isConnected && location.href === item.source) item.trigger.focus({ preventScroll: true });
    };
  }, [item]);
  useEffect(() => {
    let alive = true;
    const timeout = window.setTimeout(() => {
      if (alive) {
        alive = false;
        setFailure(navigator.onLine ? 'network' : 'offline');
      }
    }, 12000);
    async function load() {
      try {
        const [module, product] = await Promise.all([
          import('./quick-detail'),
          browser().api.catalog.productCommercial(item.id),
        ]);
        if (!alive) return;
        if (
          !product ||
          product.id !== item.id ||
          product.store_id !== item.store ||
          product.catalog_metadata?.product_id !== item.id ||
          !Array.isArray(product.catalog_metadata.variants)
        ) {
          setFailure('unavailable');
          return;
        }
        setLoaded({ View: module.QuickDetail, product });
      } catch {
        if (alive) setFailure(navigator.onLine ? 'network' : 'offline');
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      alive = false;
      window.clearTimeout(timeout);
    };
  }, [attempt, item]);
  return (
    <dialog
      ref={dialog}
      className="quick-sheet"
      aria-labelledby="quick-heading"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className="quick-panel">
        <header className="quick-header">
          <h2 id="quick-heading">Compra rápida</h2>
          <button type="button" aria-label="Cerrar compra rápida" onClick={dismiss}>
            <X aria-hidden="true" size={21} />
          </button>
        </header>
        {loaded ? (
          <loaded.View
            key={session?.user.id ?? 'guest'}
            product={loaded.product}
            metadata={loaded.product.catalog_metadata!}
            preview={item}
            replace={replace}
            leave={leave}
            dismiss={dismiss}
          />
        ) : (
          <div className="quick-wait">
            <h3>{item.title}</h3>
            {failure ? (
              <div role="alert">
                <p>
                  {failure === 'unavailable'
                    ? 'Esta publicación cambió o ya no está disponible.'
                    : failure === 'offline'
                      ? 'Sin conexión. Vuelve a conectarte para comprobar el precio y las opciones.'
                      : 'No pudimos comprobar el precio y las opciones.'}
                </p>
                <div className="quick-links">
                  {failure !== 'unavailable' && (
                    <button
                      className="button secondary"
                      onClick={() => {
                        setFailure(null);
                        setAttempt((n) => n + 1);
                      }}
                    >
                      <RotateCw size={16} aria-hidden />
                      Reintentar
                    </button>
                  )}
                  <Link href={item.href} replace={replace} prefetch={false} onNavigate={leave}>
                    Ver ficha <ArrowUpRight size={17} aria-hidden />
                  </Link>
                </div>
              </div>
            ) : (
              <p role="status">Comprobando precio y opciones…</p>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
