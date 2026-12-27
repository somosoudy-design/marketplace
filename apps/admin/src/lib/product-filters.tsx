'use client';
import { MODERATION_LABEL } from '@kora/core';
import { useSearchParams } from 'next/navigation';
import { clearLandingFilter } from './panel-filters';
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
function Provider({ children, state = '' }: { children: ReactNode; state?: string }) {
  const [filters, set] = useState({ ...initial, state });
  return (
    <Context.Provider
      value={{
        filters,
        change: (value) => {
          if (value.state !== undefined) clearLandingFilter('estado');
          set((previous) => ({ ...previous, page: 0, ...value }));
        },
        reset: () => {
          clearLandingFilter('estado');
          set(initial);
        },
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
  const state = useSearchParams().get('estado') ?? '';
  return (
    <Provider key={userId + '/' + store?.id} state={Object.hasOwn(MODERATION_LABEL, state) ? state : ''}>
      {children}
    </Provider>
  );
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
