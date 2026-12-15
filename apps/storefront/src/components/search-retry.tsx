'use client';

import type { ReactNode } from 'react';
import { useCatalogSubmit } from '@/lib/catalog-navigation';

export function SearchRetry({ action, query, label, children }: {
  action: string; query: string; label: string; children: ReactNode;
}) {
  const { pending, submit } = useCatalogSubmit();
  return (
    <form action={action} className="empty-search" aria-busy={pending} onSubmit={submit}>
      {children}
      <label htmlFor="empty-search-query">{label}</label>
      <div>
        <input key={query} id="empty-search-query" type="search" name="q" defaultValue={query}
          enterKeyHint="search" placeholder="Busca otro producto" />
        <button type="submit" className="button" disabled={pending}>{pending ? 'Buscando…' : 'Buscar'}</button>
      </div>
      <span className="sr-only" role="status">{pending ? 'Buscando productos…' : ''}</span>
    </form>
  );
}
