'use client';
import { useEffect, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SearchX, RefreshCw, WifiOff, Heart, ShoppingBag, Store, UserRound } from 'lucide-react';
export function CatalogRecovery({ href, message }: { href: string; message: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [attempted, setAttempted] = useState(false);
  const [network, setNetwork] = useState<'idle' | 'offline' | 'back'>('idle');
  useEffect(() => {
    function offline() { setNetwork('offline'); }
    function online() { setNetwork('back'); }
    if (!navigator.onLine) offline();
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    return () => {
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
    };
  }, []);
  const listing = href.startsWith('/buscar');
  const Icon = network === 'offline' ? WifiOff : RefreshCw;
  const help = network === 'offline'
    ? 'Sin conexión. Cuando vuelva internet, podrás intentarlo de nuevo.'
    : network === 'back'
      ? 'Ya tienes conexión. Vuelve a intentarlo.'
      : attempted && !pending
        ? 'Todavía no responde. Espera un momento o sigue explorando.'
        : 'Puede ser un problema temporal. Inténtalo de nuevo en un momento.';

  return (
    <section className="state state-empty recovery-page catalog-recovery" aria-labelledby="catalog-recovery-title">
      <span className="state-icon"><Icon aria-hidden="true" size={25} /></span>
      <h1 id="catalog-recovery-title">{message}</h1>
      <p role="status">{help}</p>
      {/* An empty reference resolves to this exact document, including its query,
          when JavaScript is disabled or the bundle has not loaded yet. */}
      <a className="button" href="" aria-busy={pending} aria-disabled={pending || undefined}
        onClick={(event) => {
          if (event.button || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          if (pending) return;
          if (!navigator.onLine) { setNetwork('offline'); return; }
          setNetwork('idle');
          setAttempted(true);
          start(() => router.refresh());
        }}>
        {pending ? 'Intentando de nuevo…' : 'Volver a intentar'}
      </a>
      <Link prefetch={false} className="text-link" href={listing ? '/' : '/buscar'}>
        {listing ? 'Volver al inicio' : 'Explorar el catálogo'}
      </Link>
    </section>
  );
}

export function Empty({
  title,
  text,
  href = '/buscar',
  action = 'Explorar productos',
  kind = 'search',
  primary = false,
  children,
}: {
  title: string;
  text: string;
  href?: string;
  action?: string;
  children?: ReactNode;
  primary?: boolean;
  kind?: 'search' | 'favorites' | 'cart' | 'store' | 'account';
}) {
  const Icon = { search: SearchX, favorites: Heart, cart: ShoppingBag, store: Store, account: UserRound }[kind];
  const Heading = primary || kind === 'cart' || kind === 'account' ? 'h1' : 'h2';
  return (
    <section className="state state-empty">
      <span className="state-icon"><Icon size={26} aria-hidden="true" /></span>
      <Heading>{title}</Heading>
      <p>{text}</p>
      {children}
      <Link prefetch={false} className={children ? "text-link" : "button"} href={href}>
        {action}
      </Link>
    </section>
  );
}
