'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, LayoutGrid, Search, ShoppingBag } from 'lucide-react';
import { presentAvailability } from '@kora/core';
import { configured } from '@/lib/env';
import { canSuggest, suggestionItems, type Match } from '@/lib/search-suggestions';
import { HeaderSearchInput } from './header-search-input';

export function SearchSuggestions() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [selection, select] = useState(-1);
  const [matches, setMatches] = useState<{ term: string; rows: Match[] }>();
  const list = useRef<HTMLUListElement>(null);
  const term = text.trim();
  const lookup = open && configured && canSuggest(term);
  const pending = lookup && matches?.term !== term;
  const items = suggestionItems(term, lookup && matches?.term === term ? matches.rows : []);

  useEffect(() => {
    if (!lookup) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/suggestions', {
          method: 'POST', credentials: 'omit', signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ term }),
        });
        const rows: Match[] = response.ok ? await response.json() : [];
        if (!signal.aborted) setMatches({ term, rows });
      } catch {
        // A failed preview must never block submitting the full search.
        if (!signal.aborted) setMatches({ term, rows: [] });
      }
    }, 280);
    // A native GET can unload WebKit before React runs effect cleanup.
    const form = document.getElementById('header-search');
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    const cancel = () => { clearTimeout(timer); controller.abort(); };
    const onNavigate = (event: Event) => {
      if ('navigationType' in event && event.navigationType === 'traverse') {
        cancel();
        setOpen(false);
        select(-1);
      }
    };
    form?.addEventListener('submit', cancel);
    navigation?.addEventListener('navigate', onNavigate);
    window.addEventListener('pagehide', cancel);
    return () => {
      form?.removeEventListener('submit', cancel);
      navigation?.removeEventListener('navigate', onNavigate);
      window.removeEventListener('pagehide', cancel);
      cancel();
    };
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
    document.querySelector<HTMLInputElement>('#header-search input[type="search"]')?.blur();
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
        {!term ? 'Accesos rápidos' : pending ? 'Buscando productos…' : items.some(item => item.category) ? 'Categoría y productos' : items.length > 1 ? 'Productos sugeridos' : 'Buscar en el catálogo'}
      </div>
      <ul ref={list} id="search-options" role="listbox" aria-label="Sugerencias">
        {items.map((item, i) => {
          const Icon = item.category ? LayoutGrid : item.product ? ShoppingBag : term ? Search : ArrowUpRight;
          const hint = [item.mode && presentAvailability(item.mode)?.label, item.seller].filter(Boolean).join(' · ');
          return <li key={item.href} id={'suggestion-' + i} role="option" aria-selected={i === selection}
            onMouseDown={e => e.preventDefault()} onClick={() => choose(i)}>
            <Icon size={17} aria-hidden="true" />
            <div className="suggestion-copy">
              <span>{item.title}</span>
              {hint && <small>{hint}</small>}
            </div>
          </li>;
        })}
      </ul>
    </div>}
  </>;
}
