'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

// Save only a recognized view in the link. Keep buyer details, names and typed text out of URLs.
export function usePanelTab<T extends string>(
  values: readonly T[],
  key: 'tab' | 'etapa' | 'estado' = 'tab',
): [T, (value: T) => void] {
  const params = useSearchParams();
  const value = values.find((item) => item === params.get(key)) ?? values[0]!;
  return [
    value,
    (next) => {
      const url = new URL(window.location.href);
      if (next === values[0]) url.searchParams.delete(key);
      else if (values.includes(next)) url.searchParams.set(key, next);
      else return;
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    },
  ];
}

/** Pause while typing and reset immediately when clearing the field. */
export function useListQuery(query: string) {
  const trimmed = query.trim();
  const [settled, setSettled] = useState(trimmed);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(trimmed), trimmed ? 240 : 0);
    return () => window.clearTimeout(timer);
  }, [trimmed]);
  return trimmed ? settled : '';
}

// A landing filter must stop selecting its previous queue after a user resets it.
// Search terms, names and selectors entered by hand stay in component state.
export function clearLandingFilter(...keys: ('estado' | 'pago' | 'etapa')[]) {
  const url = new URL(window.location.href);
  if (!keys.some((k) => url.searchParams.has(k))) return;
  for (const key of keys) url.searchParams.delete(key);
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
}
