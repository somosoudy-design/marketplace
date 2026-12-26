'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
export const catalogPageSize = 25;
const initial = { query: '', storeId: '', state: '', page: 0 };
type Values = typeof initial;
const Context = createContext<{ filters: Values; change: (x: Partial<Values>) => void; reset: () => void } | null>(
  null,
);
/** Kept only between the list and the product editor, isolated by account and shop. */
function Provider({ children }: { children: ReactNode }) {
  const [filters, set] = useState(initial);
  return (
    <Context.Provider
      value={{
        filters,
        change: (value) => set((previous) => ({ ...previous, page: 0, ...value })),
        reset: () => set(initial),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function AdminCatalogLayout({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  return <Provider key={userId}>{children}</Provider>;
}
export function SellerCatalogLayout({ children }: { children: ReactNode }) {
  const { userId } = useAuth(),
    { store } = useStore();
  return <Provider key={userId + '/' + store?.id}>{children}</Provider>;
}
export function useProductFilters() {
  const state = useContext(Context);
  if (!state) throw new Error('Se necesita el contexto del catálogo.');
  return state;
}
export function moveCatalogPage(element: HTMLElement | null, move: () => void) {
  move();
  if (element) {
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}
export const nameFilter = (term: string) => '%' + term.replace(/[\\%_]/g, (value) => '\\' + value) + '%';
