'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Search, ShoppingBag } from 'lucide-react';
import { browser } from '@/lib/browser';
import { configured } from '@/lib/env';
import { suggestionItems } from '@/lib/search-suggestions';
import { HeaderSearchInput } from './header-search-input';

type Match = { slug: string; title: string };
export function SearchSuggestions() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [selection, select] = useState(-1);
  const [matches, setMatches] = useState<{ term: string; rows: Match[] }>();
  const list = useRef<HTMLUListElement>(null);
  const term = text.trim();
  const lookup = open && configured && term.length >= 2 && term.length <= 100 && !term.includes('@');
  const pending = lookup && matches?.term !== term;
  const items = suggestionItems(term, lookup && matches?.term === term ? matches.rows : []);

  useEffect(() => {
    if (!lookup) return;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const results = await browser().api.catalog.search({ query: term, limit: 6 });
        if (live) setMatches({ term, rows: results.filter(p => !p.is_demo).map(({ title, slug }) => ({ title, slug })) });
      } catch {
        // A failed preview must never block submitting the full search.
        if (live) setMatches({ term, rows: [] });
      }
    }, 280);
    return () => { live = false; clearTimeout(timer); };
  }, [lookup, term]);

  function refresh(value: string) {
    setText(value);
    select(-1);
    setOpen(true);
  }
  function dismiss() {
    setOpen(false);
    select(-1);
  }
  function choose(index: number) {
    const item = items[index];
    if (!item) return;
    dismiss();
    router.push(item.href);
  }
  return <>
    <HeaderSearchInput role="combobox" autoComplete="off" enterKeyHint="search"
      aria-expanded={open} aria-autocomplete="list" aria-controls={open ? 'search-options' : undefined}
      aria-activedescendant={open && selection >= 0 ? 'suggestion-' + selection : undefined}
      onFocus={e => refresh(e.currentTarget.value)}
      onClick={e => { if (!open) refresh(e.currentTarget.value); }}
      onChange={e => refresh(e.currentTarget.value)}
      onBlur={dismiss}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          dismiss();
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          if (!open) { refresh(event.currentTarget.value); return; }
          const next = event.key === 'ArrowDown' ? (selection + 1) % items.length
            : selection <= 0 ? items.length - 1 : selection - 1;
          select(next);
          list.current?.children[next]?.scrollIntoView({ block: 'nearest' });
        } else if (event.key === 'Enter' && open && selection >= 0) {
          event.preventDefault();
          event.currentTarget.blur();
          choose(selection);
        }
      }}
    />
    {open && <div className="search-preview">
      <div className="preview-label" role="status">
        {!term ? 'Accesos rápidos' : pending ? 'Buscando productos…' : items.length > 1 ? 'Productos sugeridos' : 'Buscar en el catálogo'}
      </div>
      <ul ref={list} id="search-options" role="listbox" aria-label="Sugerencias">
        {items.map((item, i) => {
          const Icon = item.product ? ShoppingBag : term ? Search : ArrowUpRight;
          return <li key={item.href} id={'suggestion-' + i} role="option" aria-selected={i === selection}
            onMouseDown={e => e.preventDefault()} onClick={() => choose(i)}>
            <Icon size={17} aria-hidden="true" /><span>{item.title}</span>
          </li>;
        })}
      </ul>
    </div>}
  </>;
}
