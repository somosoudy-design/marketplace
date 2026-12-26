'use client';
import type { ReactNode } from 'react';
import { useCatalogSubmit } from '@/lib/catalog-navigation';
export function SearchSortControl({ value, children, action = '/buscar', editorial = false }: { value: string; children: ReactNode; action?: string; editorial?: boolean }) {
  const { pending, submit } = useCatalogSubmit();
  return <form action={action} className="search-sort" aria-busy={pending} onSubmit={submit}>
    {children}
    <label htmlFor="catalog-sort"><span id="catalog-sort-label">Ordenar por</span>
      <select id="catalog-sort" aria-labelledby="catalog-sort-label" name="sort" defaultValue={value} onChange={event => event.currentTarget.form?.requestSubmit()}>
        <option value="relevance">{editorial ? 'Destacados' : 'Relevancia'}</option><option value="newest">Más recientes</option>
        <option value="price_asc">Menor precio</option><option value="price_desc">Mayor precio</option><option value="popular">Más populares</option>
      </select>
    </label>
    <span className="sort-feedback" role="status">{pending ? 'Actualizando…' : ''}</span>
    <noscript><button type="submit" className="button secondary">Ordenar</button></noscript>
  </form>;
}
