'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

// Save only a recognized view in the link. Keep buyer details, names and typed text out of URLs.
export function usePanelTab<T extends string>(values: readonly T[]): [T, (value: T) => void] {
  const params = useSearchParams();
  const value = values.find(item => item === params.get('tab')) ?? values[0]!;
  return [value, next => {
    const url = new URL(window.location.href);
    if (next === values[0]) url.searchParams.delete('tab');
    else if (values.includes(next)) url.searchParams.set('tab', next);
    else return;
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }];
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
