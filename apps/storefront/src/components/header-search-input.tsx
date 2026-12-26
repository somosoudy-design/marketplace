'use client';
import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** Native GET forms can restore edited values from history independently of React. */
export function HeaderSearchInput(props: React.InputHTMLAttributes<HTMLInputElement> = {}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = (pathname === '/buscar' || pathname.startsWith('/tienda/')) ? params.get('q') ?? '' : '';
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const restoreSubmittedQuery = () => {
      if (!input.current) return;
      const url = new URL(window.location.href);
      input.current.value = (url.pathname === '/buscar' || url.pathname.startsWith('/tienda/')) ? url.searchParams.get('q') ?? '' : '';
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const afterHistoryRestoration = () => {
      clearTimeout(timer);
      timer = setTimeout(restoreSubmittedQuery, 0);
    };
    // Browser form restoration can run after popstate, so synchronize on the
    // next task rather than letting that restoration overwrite our value.
    // BFCache restores the old document without remounting; popstate also covers
    // same-document history. Read the destination URL, never a stale closure.
    // Also reconcile when hydration resumes after a document was restored.
    // A visitor can already be typing into the server-rendered input.
    const restoreUnlessEditing = () => {
      if (input.current?.ownerDocument?.activeElement !== input.current) restoreSubmittedQuery();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) afterHistoryRestoration();
      else restoreUnlessEditing();
    };
    restoreUnlessEditing();
    const field = input.current;
    // The notification control appears after sign-in and can leave a very narrow input.
    const size = field && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(([entry]) => {
      if (entry) field.placeholder = entry.contentRect.width < 164 ? 'Buscar' : 'Buscar productos';
    }) : undefined;
    if (field) size?.observe(field);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('popstate', afterHistoryRestoration);
    return () => {
      clearTimeout(timer);
      size?.disconnect();
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('popstate', afterHistoryRestoration);
    };
  }, [pathname, query]);
  return <input key={`${pathname}:${query}`} {...props} ref={input} id="header-product-query" type="search" name="q" aria-label="Buscar productos" placeholder="Buscar" defaultValue={query} />;
}
