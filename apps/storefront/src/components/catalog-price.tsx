'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { convertFromUSD, formatVES } from '@kora/core';
import { configured } from '@/lib/env';
import { money } from '@/lib/format';

// undefined while unresolved or offline. Only an explicit server miss is null.
const ReferenceRate = createContext<number | null | undefined>(undefined);
const referenceRateKey = ['public-usd-ves'] as const;

type DocumentNavigation = Event & {
  destination?: { sameDocument: boolean };
  downloadRequest?: string | null;
  signal?: AbortSignal;
};

/** One current reference for all merchandise prices on the page. The server still quotes payments. */
export function CatalogRateProvider({ children, ready, pathname }: { children: ReactNode; ready: boolean; pathname: string }) {
  const catalog = pathname === '/' || pathname === '/buscar' || pathname === '/carrito' || pathname.startsWith('/tienda/') || pathname === '/favoritos' || pathname.startsWith('/p/');
  const queryClient = useQueryClient();
  const active = useRef(false);
  const [canLoad, setCanLoad] = useState(false);

  useEffect(() => {
    if (!configured) return;
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    const listeners = new AbortController();
    let pending: AbortSignal | undefined;
    const activate = () => {
      pending = undefined;
      active.current = true;
      setCanLoad(true);
    };
    const suspend = () => {
      active.current = false;
      setCanLoad(false);
      void queryClient.cancelQueries({ queryKey: referenceRateKey, exact: true });
    };
    const onPageHide = () => {
      pending = undefined;
      suspend();
    };
    const onNavigate = (event: Event) => {
      const { destination, downloadRequest, signal } = event as DocumentNavigation;
      if (destination?.sameDocument !== false || downloadRequest != null) return;
      pending = signal;
      suspend();
      signal?.addEventListener('abort', () => {
        if (pending === signal) activate();
      }, { once: true, signal: listeners.signal });
    };

    const options = { signal: listeners.signal };
    window.addEventListener('pageshow', activate, options);
    window.addEventListener('pagehide', onPageHide, options);
    navigation?.addEventListener('navigate', onNavigate, options);
    if (document.readyState === 'complete') activate();
    return () => listeners.abort();
  }, [queryClient]);

  const status = useQuery({
    queryKey: referenceRateKey,
    enabled: configured && ready && catalog && canLoad,
    queryFn: async ({ signal }): Promise<number | null> => {
      // An observer may still schedule a fetch before the disabled state renders.
      if (!active.current) {
        void queryClient.cancelQueries({ queryKey: referenceRateKey, exact: true });
        return null;
      }
      const response = await fetch('/api/reference-rate', { signal, credentials: 'omit', cache: 'no-store' });
      if (!response.ok) throw new Error('Referencia no disponible');
      const { rate } = await response.json();
      return Number.isFinite(rate) && rate > 0 ? rate : null;
    },
    staleTime: 90_000,
    refetchInterval: 60_000,
  });
  const rate = catalog && canLoad && status.isSuccess && !status.isStale && status.fetchStatus !== 'paused'
    ? status.data : undefined;
  return <ReferenceRate.Provider value={rate}>{children}</ReferenceRate.Provider>;
}

/** An indicative amount only. Never pass it to checkout, plans or payment. */
export function CartReference({ usd }: { usd: number | null }) {
  const rate = useContext(ReferenceRate);
  if (usd == null || !Number.isFinite(usd) || usd <= 0) return null;
  if (rate === null) return <span className="cart-reference">La referencia en bolívares no está disponible por ahora.</span>;
  if (rate == null || !Number.isFinite(rate) || rate <= 0) return null;
  return <span className="cart-reference">
    <span>Referencia</span><span>{formatVES(convertFromUSD(usd, rate, 'VES'))}</span>
  </span>;
}

export function CatalogPrice({ usd, compareAt }: { usd: number | null; compareAt?: number | null }) {
  const rate = useContext(ReferenceRate);
  if (usd == null || !Number.isFinite(usd)) return <strong>Precio no disponible</strong>;
  const inDollars = money(usd);
  const previous = compareAt != null && Number.isFinite(compareAt) && compareAt > usd
    ? <del><span className="sr-only">Antes </span>{money(compareAt)}</del> : null;
  if (rate == null) return <span className="catalog-price"><strong>{inDollars}</strong>{previous}</span>;
  const equivalent = formatVES(convertFromUSD(usd, rate, 'VES'));
  return (
    <span className="catalog-price">
      <strong className="catalog-price-ves" title="Referencia a la tasa vigente">
        {equivalent}<span className="sr-only">, referencia en bolívares</span>
      </strong>
      <span className="catalog-price-usd">{inDollars}{previous}</span>
    </span>
  );
}
