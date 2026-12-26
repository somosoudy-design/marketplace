'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, BatteryCharging, Cable, Camera, Gamepad2, Headphones, Heart, House, Keyboard, Laptop, LayoutGrid, Mic, PackageCheck, Search, ShoppingBag, Smartphone, Sparkles, Speaker, Watch, type LucideIcon } from 'lucide-react';
import { presentAvailability } from '@kora/core';
import { configured } from '@/lib/env';
import { canSuggest, highlightedParts, suggestionItems, type Match } from '@/lib/search-suggestions';
import { HeaderSearchInput } from './header-search-input';

const productSymbols: [RegExp, LucideIcon][] = [
  [/aud[ií]fon|auricular|earbuds|airpods|headset/i, Headphones],
  [/parlante|corneta|altavoz|bocina|speaker/i, Speaker],
  [/micr[oó]fono/i, Mic],
  [/c[aá]mara|webcam|gimbal/i, Camera],
  [/teclado/i, Keyboard],
  [/cargador|bater[ií]a|power ?bank/i, BatteryCharging],
  [/cable|adaptador|hub |usb[- ]c/i, Cable],
  [/laptop|monitor|port[aá]til|tablet/i, Laptop],
  [/tel[eé]fono|iphone|smartphone|celular/i, Smartphone],
  [/reloj|watch/i, Watch],
  [/control|consola|gamepad/i, Gamepad2],
  [/belleza|maquillaje|rubor|labial|sombra|brocha/i, Sparkles],
  [/decoraci[oó]n|maceta|l[aá]mpara|organizador/i, House],
];

function previewIcon(title: string, href: string, product?: boolean, category?: boolean) {
  if (category || href === '/buscar') return LayoutGrid;
  if (product) return productSymbols.find(([match]) => match.test(title))?.[1] ?? ShoppingBag;
  if (href === '/favoritos') return Heart;
  if (href.includes('availability=')) return PackageCheck;
  if (href.includes('sort=')) return Sparkles;
  return Search;
}

export function SearchSuggestions() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [selection, select] = useState(-1);
  const [matches, setMatches] = useState<{ term: string; rows: Match[]; failed?: boolean }>();
  const list = useRef<HTMLUListElement>(null);
  const term = text.trim();
  const lookup = open && configured && canSuggest(term);
  const pending = lookup && matches?.term !== term;
  const items = suggestionItems(term, lookup && matches?.term === term ? matches.rows : []);

  useEffect(() => {
    const viewport = window.visualViewport;
    const el = list.current;
    if (!open || !viewport || !el) return;
    // The mobile keyboard can shrink the visible area without changing the layout viewport.
    const measure = () => {
      const space = viewport.height + viewport.offsetTop - el.getBoundingClientRect().top - 18;
      el.style.setProperty('--preview-height', Math.max(96, Math.floor(space)) + 'px');
    };
    measure();
    viewport.addEventListener('resize', measure);
    viewport.addEventListener('scroll', measure);
    return () => {
      viewport.removeEventListener('resize', measure);
      viewport.removeEventListener('scroll', measure);
    };
  }, [open]);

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
        if (!response.ok) throw new Error('suggestions');
        const rows: Match[] = await response.json();
        if (!Array.isArray(rows)) throw new Error('suggestions');
        if (!signal.aborted) setMatches({ term, rows });
      } catch {
        // A failed preview must never block submitting the full search.
        if (!signal.aborted) setMatches({ term, rows: [], failed: true });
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
          const menu = list.current;
          const option = menu?.children[next];
          if (menu && option) {
            const row = option.getBoundingClientRect();
            const box = menu.getBoundingClientRect();
            if (row.top < box.top) menu.scrollTop += row.top - box.top;
            else if (row.bottom > box.bottom) menu.scrollTop += row.bottom - box.bottom;
          }
        } else if (event.key === 'Enter' && open && selection >= 0) {
          event.preventDefault();
          event.currentTarget.blur();
          choose(selection);
        }
      }}
    />
    {open && <div className="search-preview">
      <div className="preview-label" role="status">
        {!term ? 'Accesos rápidos' : pending ? 'Buscando productos…' : matches?.term === term && matches.failed ? 'Sin conexión a las sugerencias' : items.some(item => item.category) ? 'Categoría y productos' : items.length > 1 ? 'Productos sugeridos' : 'Buscar en el catálogo'}
      </div>
      <ul ref={list} id="search-options" role="listbox" aria-label="Sugerencias">
        {items.map((item, i) => {
          const Icon = previewIcon(item.title, item.href, item.product, item.category);
          const hint = [item.mode && presentAvailability(item.mode)?.label, item.seller].filter(Boolean).join(' · ');
          return <li key={item.href} id={'suggestion-' + i} role="option" aria-selected={i === selection}
            onMouseDown={e => e.preventDefault()} onClick={() => choose(i)}>
            <div className="suggestion-symbol" aria-hidden="true"><Icon size={18} /></div>
            <div className="suggestion-copy">
              <span>{item.product ? highlightedParts(item.title, term).map(({ text, match }, j) =>
                match ? <mark key={j}>{text}</mark> : text) : item.title}</span>
              {hint && <small>{hint}</small>}
            </div>
            {!item.product && <ArrowUpRight size={16} aria-hidden="true" className="suggestion-open" />}
          </li>;
        })}
      </ul>
    </div>}
  </>;
}
