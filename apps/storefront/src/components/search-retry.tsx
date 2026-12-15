'use client';

import type { ReactNode } from 'react';
import { useCatalogSubmit } from '@/lib/catalog-navigation';

export function EditHeaderQuery({ inline = false }: { inline?: boolean } = {}) {
  return <a className={inline ? 'edit-query-link text-link' : 'button'} href="#header-product-query" onClick={event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const field = document.getElementById('header-product-query') as HTMLInputElement | null;
    if (!field || field.disabled) return;
    field.focus();
    if (document.activeElement !== field) return;
    event.preventDefault();
    field.select();
  }}>Editar búsqueda</a>;
}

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
