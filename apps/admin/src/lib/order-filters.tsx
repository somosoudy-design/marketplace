'use client';
import { useSearchParams } from 'next/navigation';
import { clearLandingFilter } from './panel-filters';
import { createContext, useContext, useState, type ReactNode } from 'react';

// Keep the search only while moving between the list and its detail. Do not put customer searches
// in browser history or persistent storage. The layout remounts on account changes.
const initial = { query: '', status: '', pay: '', page: 0 };
type Filters = typeof initial;
const Context = createContext<{ filters: Filters; change: (v: Partial<Filters>) => void; reset: () => void } | null>(
  null,
);

export function OrderFilters({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  const [filters, set] = useState(() => ({
    ...initial,
    status: params.get('estado') === 'activos' ? 'activos' : '',
    pay: params.get('pago') === 'refund_due' ? 'refund_due' : '',
  }));
  const change = (v: Partial<Filters>) => {
    if (v.status !== undefined) clearLandingFilter('estado');
    if (v.pay !== undefined) clearLandingFilter('pago');
    set((prev) => ({ ...prev, page: 0, ...v }));
  };
  const reset = () => {
    clearLandingFilter('estado', 'pago');
    set(initial);
  };
  return <Context.Provider value={{ filters, change, reset }}>{children}</Context.Provider>;
}

export function useOrderFilters() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('Orders require the shared panel order layout.');
  return ctx;
}
