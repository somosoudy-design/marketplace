'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';

// Keep the search only while moving between the list and its detail. Do not put customer searches
// in browser history or persistent storage. The layout remounts on account changes.
const initial = { query: '', status: '', pay: '', page: 0 };
type Filters = typeof initial;
const Context = createContext<{ filters: Filters; change: (v: Partial<Filters>) => void; reset: () => void } | null>(
  null,
);

export function OrderFilters({ children }: { children: ReactNode }) {
  const [filters, set] = useState(initial);
  return (
    <Context.Provider
      value={{ filters, change: (v) => set((prev) => ({ ...prev, page: 0, ...v })), reset: () => set(initial) }}
    >
      {children}
    </Context.Provider>
  );
}

export function useOrderFilters() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('Orders require the shared panel order layout.');
  return ctx;
}
