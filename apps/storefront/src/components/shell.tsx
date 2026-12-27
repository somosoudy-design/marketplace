'use client';
import { StoreConnection } from './store-connection';
import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { SearchSuggestions } from './search-suggestions';
import { BrowseNavigation } from './browse-navigation';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, Heart, ShoppingBag, UserRound, ArrowUpRight, ArrowLeft, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { brand } from '@/lib/format';
import { captureBuyerApi } from '@/lib/actor-api';
import { useAccount } from '@/lib/providers';
import { NotificationLink } from './notifications';
import { MobileNavigation } from './mobile-navigation';
import { BrandMark } from './brand-mark';
import { useGuestCartState } from '@/lib/guest-hooks';
import { CatalogRateProvider } from './catalog-price';
import { useCatalogSubmit } from '@/lib/catalog-navigation';
/** Keep the last listing in this mounted shell only. Shared product links stay clean. */
function ListingReturn({ pathname }: { pathname: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const listing = useRef<string | null>(null);
  useEffect(() => {
    if (pathname.startsWith('/p/')) return;
    listing.current = pathname === '/' || pathname === '/buscar' || pathname === '/favoritos' || pathname.startsWith('/tienda/')
      ? window.location.pathname + window.location.search
      : null;
  }, [pathname, params]);
  if (!pathname.startsWith('/p/')) return null;
  return <button type="button" className="product-back" aria-label="Volver al listado" onClick={() => {
    // Use browser restoration only when the preceding entry is the exact listing.
    // A gallery anchor or a related product may have intervened.
    const navigation = (window as Window & { navigation?: {
      currentEntry?: { index: number } | null;
      entries(): Array<{ url?: string | null }>;
    } }).navigation;
    const index = navigation?.currentEntry?.index ?? -1;
    const previous = index > 0 ? navigation?.entries()[index - 1]?.url : null;
    if (listing.current && previous === window.location.origin + listing.current) router.back();
    else router.replace(listing.current ?? '/buscar');
  }}><ArrowLeft size={22} aria-hidden="true" /></button>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const search = useCatalogSubmit();
  const header = useRef<HTMLElement>(null);
  const [searchRoute, setSearchRoute] = useState<string | null>(null);
  const searchOpen = searchRoute === pathname;
  const searchToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (searchOpen) header.current?.querySelector<HTMLInputElement>('.searchbox input')?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const element = header.current;
    const shell = element?.parentElement;
    if (!element || !shell) return;
    const measure = () => {
      // Access screens hide the mobile header. Let the next route use its
      // own fallback until the visible header has a measurable height.
      const height = element.offsetHeight;
      if (height) shell.style.setProperty('--sticky-header-height', height + 'px');
      else shell.style.removeProperty('--sticky-header-height');
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  const focused = pathname === '/checkout' || pathname.startsWith('/pagar/');
  const product = pathname.startsWith('/p/');
  const accessForm = ['/registro', '/recuperar', '/eliminar-cuenta'].includes(pathname) || pathname.startsWith('/auth/');
  const mobileNavigation = !product && !focused && !['/auth','/registro','/recuperar','/eliminar-cuenta'].some(route => pathname === route || pathname.startsWith(route + '/'));
  const { session, ready, cartSyncing } = useAccount();
  const guest = useGuestCartState();
  const cart = useQuery({
    queryKey: ['cart', session?.user.id],
    queryFn: async () => { const bound=await captureBuyerApi(session!.user.id);const summary=await bound.api.cart.summaryReviewed();await bound.assertCurrent();return summary; },
    enabled: !!session && !cartSyncing,
  });
  const cartUnits =
    session ? cart.data?.groups.reduce((n, g) => n + g.lines.reduce((count, line) => count + line.quantity, 0), 0) ?? 0
      : ready ? guest.data.reduce((count, line) => count + line.quantity, 0) : 0;
  return (
    <div className={`app-shell${mobileNavigation ? ' app-shell-mobile' : ''}${product ? ' app-shell-product' : ''}`}>
      <a className="skip" href="#contenido">
        Ir al contenido
      </a>
      <header ref={header} className={`header${focused ? ' header-focused' : ''}${accessForm ? ' header-access' : ''}`}>
        <div className="header-inner" data-home={pathname === '/' || undefined} data-search-open={searchOpen || undefined}>
          <Suspense fallback={null}><ListingReturn pathname={pathname} /></Suspense>
          <Link prefetch={false} href="/" className="wordmark" aria-label={`${brand.name}, inicio`}>
            <BrandMark key={mobileNavigation || product ? 'compact' : 'full'} inverse compact={mobileNavigation || product} />
          </Link>
          {product && <noscript className="plain-access"><a href="/buscar">Catálogo</a></noscript>}
          {product && <button type="button" ref={searchToggle} className="product-search-toggle"
            aria-controls="header-search" aria-expanded={searchOpen} aria-label={searchOpen ? 'Cerrar búsqueda' : 'Abrir búsqueda'}
            onClick={() => setSearchRoute(searchOpen ? null : pathname)}>
            {searchOpen ? <X size={22} /> : <Search size={21} />}
          </button>}
          <form id="header-search" onSubmit={search.submit} aria-busy={search.pending} onKeyDown={event => {
            if (searchOpen && event.key === 'Escape') {
              setSearchRoute(null);
              searchToggle.current?.focus();
            }
          }} hidden={focused} action="/buscar" role="search" className="searchbox">
            <Search size={21} aria-hidden="true" />
            <Suspense fallback={<input id="header-product-query" type="search" name="q" aria-label="Buscar productos" placeholder="Buscar" />}><SearchSuggestions key={pathname} /></Suspense>
            <button type="submit" aria-label={search.pending ? 'Buscando productos' : 'Buscar'} disabled={search.pending}>
              <ArrowUpRight size={20} aria-hidden="true" />
              <Search className="compact-search-icon" size={20} aria-hidden="true" />
            </button>
          </form>
          <nav className="account-nav" aria-label="Tu cuenta">
            <Link prefetch={false} href="/favoritos" aria-label="Favoritos" className="header-favorites">
              <Heart size={21} />
              <span>Favoritos</span>
            </Link>
            <NotificationLink />
            <Link prefetch={false} href="/cuenta" className="header-account" aria-label={session ? 'Mi cuenta' : 'Ingresar'}>
              <UserRound size={21} />
              <span>{session ? 'Mi cuenta' : 'Ingresar'}</span>
            </Link>
            <Link
              prefetch={false}
              href="/carrito"
              className="header-cart"
              aria-label={`Carrito${(session ? !!cart.data : ready && guest.ready && !guest.error) ? `, ${cartUnits} ${cartUnits === 1 ? 'unidad' : 'unidades'}` : ''}`}
            >
              <ShoppingBag size={21} />
              <span>Carrito</span>{' '}
              {!!cartUnits && <b className="count" aria-hidden="true">{cartUnits}</b>}
            </Link>
          </nav>
        </div>
        <BrowseNavigation pathname={pathname} hidden={focused} />
        <StoreConnection pathname={pathname} />
      </header>
      <main id="contenido" tabIndex={-1}>
        {/^\/(?:carrito|checkout|pagar|cuenta|favoritos|direcciones|pedidos|registro|recuperar|notificaciones)(?:\/|$)/.test(pathname) && (
          <noscript>
            <section className="wrap plain-help">
              <h1>Activa JavaScript para continuar</h1>
              <p className="plain-notice">Después de activarlo en tu navegador, vuelve a cargar esta página. Mientras tanto, puedes consultar productos y precios.</p>
              <a className="button" href="/buscar">Seguir explorando</a>
              <a className="button secondary" href="/contacto">Obtener ayuda</a>
            </section>
          </noscript>
        )}
        <CatalogRateProvider pathname={pathname} ready={ready}>{children}</CatalogRateProvider>
      </main>
      {pathname === '/cuenta' && (
        <details className="mobile-help">
          <summary>Ayuda y políticas</summary>
          <nav aria-label="Información de MAYAMI">
            <Link prefetch={false} href="/contacto">Contacto</Link>
            <Link prefetch={false} href="/devoluciones">Devoluciones</Link>
            <Link prefetch={false} href="/privacidad">Privacidad</Link>
            <Link prefetch={false} href="/terminos">Términos</Link>
          </nav>
        </details>
      )}
      <footer className="footer wrap">
        <div className="footer-brand">
          <Link prefetch={false} className="wordmark" href="/" aria-label={`${brand.name}, inicio`}>
            <BrandMark />
          </Link>
          <p>{brand.tagline}</p>
        </div>
        <div className="footer-links">
          <nav aria-label="Información legal"><h2>Legal</h2>
            <Link prefetch={false} href="/terminos">Términos</Link>
            <Link prefetch={false} href="/privacidad">Privacidad</Link>
          </nav>
          <nav aria-label="Atención al cliente"><h2>Ayuda</h2>
            <Link prefetch={false} href="/devoluciones">Devoluciones</Link>
            <Link prefetch={false} href="/contacto">Contacto</Link>
          </nav>
        </div>
        <Link prefetch={false} className="footer-catalog" href="/buscar">
          Explorar el catálogo <ArrowUpRight size={16} />
        </Link>
      </footer>
      {mobileNavigation && <MobileNavigation pathname={pathname} cartUnits={cartUnits} cartKnown={session ? !!cart.data && !cartSyncing : ready && guest.ready && !guest.error} />}
    </div>
  );
}
