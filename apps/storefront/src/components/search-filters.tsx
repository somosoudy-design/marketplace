'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { SlidersHorizontal, X } from 'lucide-react';
import { priceRange } from '@/lib/catalog-price-range';
import { useCatalogSubmit } from '@/lib/catalog-navigation';

function clearPriceError(form: HTMLFormElement | null) {
  form?.querySelectorAll('.price-inputs input').forEach((field) => {
    field.removeAttribute('aria-invalid');
    field.setAttribute('aria-describedby', 'price-hint');
  });
}

const fields = ['category', 'availability', 'min', 'max'] as const;
export function SearchFilters({
  children,
  categories,
  categoryLabel,
  active,
  clearHref,
  applied,
  initialProblem,
  action = '/buscar',
}: {
  initialProblem?: { message: string; field: 'min' | 'max' };
  action?: string;
  children: ReactNode;
  categories: ReactNode;
  categoryLabel: string;
  active: number;
  clearHref?: string;
  applied: readonly string[];
}) {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [problem, setProblem] = useState<string | null>(initialProblem?.message ?? null);
  const { pending, submit } = useCatalogSubmit();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const mobile = useRef(false);
  const fold = useRef<HTMLDetailsElement>(null);
  const marker = useRef<string | null>(null);
  const [category, setCategory] = useState(categoryLabel);
  const [backEntry, setBackEntry] = useState(false);
  const ownsEntry = () => !!marker.current && window.history.state?.mayamiFilters === marker.current;
  const resetDraft = useCallback(() => {
    form.current?.reset();
    setCategory(categoryLabel);
    if (fold.current) fold.current.open = !mobile.current;
    clearPriceError(form.current);
    setProblem(initialProblem?.message ?? null);
    if (initialProblem) {
      const field = form.current?.querySelector(`input[name="${initialProblem.field}"]`);
      field?.setAttribute('aria-invalid', 'true');
      field?.setAttribute('aria-describedby', 'price-error');
    }
    setDirty(false);
  }, [initialProblem, categoryLabel]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 900px)');
    const resize = () => {
      mobile.current = media.matches;
      const dialog = panel.current;
      if (!dialog) return;
      if (media.matches) {
        if (dialog.open) dialog.close();
      } else if (!dialog.open || dialog.matches(':modal')) {
        if (dialog.matches(':modal') && ownsEntry()) history.back();
        dialog.close();
        // Opening a non-modal sidebar on resize must not steal focus.
        dialog.setAttribute('open', '');
      }
      setOpen(false);
      resetDraft();
    };
    const restore = () => resetDraft();
    const restoreEntry = () => {
      const el = panel.current;
      if (!mobile.current || !el) return;
      if (ownsEntry()) {
        resetDraft();
        if (!el.open) el.showModal();
        setBackEntry(true);
        setOpen(true);
      } else if (el.matches(':modal')) {
        el.close();
        setOpen(false);
        setBackEntry(false);
        resetDraft();
        trigger.current?.focus({ preventScroll: true });
      }
    };
    resize();
    window.addEventListener('popstate', restoreEntry);
    media.addEventListener('change', resize);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('popstate', restoreEntry);
      media.removeEventListener('change', resize);
      window.removeEventListener('pageshow', restore);
    };
  }, [resetDraft]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Let the modal enter the top layer before focusing a visible control.
    const frame = requestAnimationFrame(() => {
      const dialog = panel.current;
      if (!dialog?.matches(':modal')) return;
      const invalid = dialog.querySelector<HTMLInputElement>('.price-inputs [aria-invalid="true"]');
      if (invalid) {
        invalid.focus({ preventScroll: true });
        invalid.scrollIntoView({ block: 'center' });
      } else {
        const pane = dialog.querySelector<HTMLElement>('.filter-body');
        if (pane) pane.scrollTop = 0;
        dialog.querySelector<HTMLButtonElement>('.filter-close')?.focus({ preventScroll: true });
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previous;
    };
  }, [open]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const dialog = panel.current;
    const scroller = dialog?.querySelector<HTMLElement>('.filter-body');
    if (!open || !dialog || !viewport || !scroller) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const zoom = viewport.scale > 1.05;
        const h = Math.floor(zoom ? window.innerHeight : viewport.height);
        const inset = zoom ? 0 : Math.max(0, Math.floor(window.innerHeight - viewport.offsetTop - h));
        dialog.style.setProperty('--filter-height', h + 'px');
        dialog.style.setProperty('--filter-bottom', inset + 'px');
        dialog.toggleAttribute('data-short', h < 420);
        const active = document.activeElement;
        if (
          zoom ||
          !(active instanceof HTMLInputElement) ||
          active.inputMode !== 'decimal' ||
          !scroller.contains(active)
        )
          return;
        const rect = active.getBoundingClientRect();
        const area = scroller.getBoundingClientRect();
        const note = dialog
          .querySelector(active.hasAttribute('aria-invalid') ? '#price-error' : '#price-hint')
          ?.getBoundingClientRect();
        const lower = note && note.bottom - rect.top + 8 <= area.height ? note.bottom : rect.bottom;
        if (lower > area.bottom - 4) scroller.scrollTop += lower - area.bottom + 4;
        else if (rect.top < area.top + 4) scroller.scrollTop -= area.top - rect.top + 4;
      });
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    dialog.addEventListener('focusin', update);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      dialog.removeEventListener('focusin', update);
      dialog.style.removeProperty('--filter-height');
      dialog.style.removeProperty('--filter-bottom');
      dialog.removeAttribute('data-short');
    };
  }, [open, problem]);
  function show() {
    resetDraft();
    panel.current?.close();
    panel.current?.showModal();
    marker.current = null;
    try {
      const token = crypto.randomUUID();
      history.pushState({ mayamiFilters: token }, '', location.href);
      marker.current = token;
    } catch {
      /* The button and Escape still dismiss the sheet. */
    }
    setBackEntry(ownsEntry());
    setOpen(true);
  }
  function close(consume = true) {
    resetDraft();
    panel.current?.close();
    setOpen(false);
    setBackEntry(false);
    trigger.current?.focus({ preventScroll: true });
    if (consume && ownsEntry()) history.back();
    if (!consume) marker.current = null;
  }
  function validateRange(event: FormEvent<HTMLFormElement>) {
    const minimum = event.currentTarget.elements.namedItem('min') as HTMLInputElement;
    const maximum = event.currentTarget.elements.namedItem('max') as HTMLInputElement;
    const range = priceRange(minimum.value, maximum.value);
    if (range.issue) {
      event.preventDefault();
      const field = range.field === 'min' ? minimum : maximum;
      setProblem(range.issue);
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', 'price-error');
      field.focus();
      field.scrollIntoView({ block: 'center' });
      return;
    }
    if (open && !dirty && !initialProblem) {
      event.preventDefault();
      close();
      return;
    }
    const replace = open && ownsEntry();
    const navigating = submit(event, replace);
    if (open) close(!navigating);
  }
  return (
    <aside className="search-sidebar" data-open={open}>
      <button
        ref={trigger}
        type="button"
        className="filter-toggle"
        aria-expanded={open}
        aria-busy={pending}
        aria-controls="catalog-filters"
        aria-haspopup="dialog"
        onClick={show}
      >
        <SlidersHorizontal size={17} aria-hidden="true" />{' '}
        {pending ? 'Filtrando…' : initialProblem ? 'Corregir precio' : 'Filtros'}
        {!initialProblem && active > 0 && (
          <span className="filter-count" aria-label={active === 1 ? '1 filtro activo' : `${active} filtros activos`}>
            {active}
          </span>
        )}
      </button>
      <dialog
        ref={panel}
        open
        id="catalog-filters"
        className="filter-dialog"
        aria-labelledby="catalog-filter-title"
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || !event.currentTarget.matches(':modal')) return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'a[href], summary, button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), [tabindex="0"]',
            ),
          ).filter((control) => control.getClientRects().length > 0);
          const first = controls[0],
            last = controls.at(-1);
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          }
          if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onCancel={(event) => {
          if (open) {
            event.preventDefault();
            close();
          }
        }}
        onClick={(event) => {
          if (open && event.target === event.currentTarget) close();
        }}
        onClose={() => {
          if (!panel.current?.open && mobile.current && open) close();
        }}
      >
        <form
          ref={form}
          action={action}
          className="filter-form"
          onSubmit={validateRange}
          aria-busy={pending}
          onInput={(event) => {
            if (problem && (event.target as Element).closest('.price-inputs')) {
              clearPriceError(event.currentTarget);
              setProblem(null);
            }
            const el = event.target;
            if (el instanceof HTMLInputElement && el.name === 'category') {
              setCategory(el.labels?.[0]?.textContent?.trim() || categoryLabel);
            }
            const values = new FormData(event.currentTarget);
            setDirty(JSON.stringify(fields.map((name) => String(values.get(name) ?? ''))) !== JSON.stringify(applied));
          }}
        >
          <header className="filter-heading">
            <h2 id="catalog-filter-title">
              <SlidersHorizontal size={18} aria-hidden="true" /> Filtros
            </h2>
            <noscript>
              <a href="#catalog-results">{initialProblem ? 'Ver aviso' : 'Ver resultados'}</a>
            </noscript>
            {clearHref && (
              <Link
                prefetch={false}
                href={clearHref}
                replace={backEntry}
                onNavigate={() => {
                  if (open) close(false);
                }}
              >
                Limpiar filtros
              </Link>
            )}
            <button
              type="button"
              className="filter-close"
              aria-label="Cerrar filtros sin aplicar"
              onClick={() => close()}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <p className="filter-draft" role="status">
            {pending
              ? 'Actualizando productos…'
              : problem
                ? 'Revisa el precio antes de aplicar'
                : dirty
                  ? 'Cambios pendientes de aplicar'
                  : active
                    ? 'Filtros aplicados'
                    : 'Ajusta los filtros y pulsa Aplicar'}
          </p>
          <div className="filter-body" data-price-error={!!problem || undefined}>
            <details ref={fold} className="filter-category-fold">
              <summary>
                <span>Categoría</span>
                <b>{category}</b>
              </summary>
              {categories}
            </details>
            {children}
            {problem && (
              <p id="price-error" className="error" role="alert">
                {problem}
              </p>
            )}
          </div>
          <footer className="filter-actions">
            <button type="button" className="button secondary filter-cancel" onClick={() => close()}>
              Cancelar
            </button>
            <button className="button" type="submit" disabled={pending}>
              {pending ? 'Aplicando…' : 'Aplicar filtros'}
            </button>
          </footer>
        </form>
      </dialog>
      <noscript>
        <style>{`
        .search-page .filter-draft, .search-page .filter-heading noscript { display: none; }
        .search-page .filter-form .filter-category-fold > summary { display:flex; align-items:center; min-height:44px; cursor:pointer; }
        .search-page .filter-category-fold legend { display: none; }
        .search-page .filter-category-fold > summary b { display: none; }
        .search-page .filter-form .filter-category-fold > summary::after { margin-left:auto; }
        .search-page #catalog-results { scroll-margin-top: calc(var(--sticky-header-height,108px) + 12px); }
        @media (min-width: 901px) {
          .search-page .filter-category-fold > summary { font-size:14px; font-weight:600; }
          .search-page .filter-category-fold > summary::after { content:"+"; margin-left:auto; }
          .search-page .filter-category-fold[open] > summary::after { content:"−"; }
        }
        @media (max-width: 900px) {
          .search-page .search-layout .catalog-tools { display:grid; grid-template-columns:minmax(0, 1fr); grid-template-areas:"filters" "sort"; position:static; }
          .search-page .catalog-tools::before { content:none; }
          .search-page .filter-heading { flex-wrap:wrap; padding-top:4px; }
          .search-page .filter-heading noscript { display:block; margin-left:auto; }
          .search-page .filter-heading noscript a { min-height:44px; display:flex; align-items:center; }
          .search-page .search-sidebar #catalog-filters[open] {
            display: block; position: static; max-height: none; width: 100%; margin: 0; border-radius: 14px;
          }
          .search-page .filter-form { max-height: none; }
          .search-page .filter-body { padding-bottom:10px; }
          .search-page .filter-form .filter-section { padding-top:10px; margin-top:6px; }
          .search-page .filter-toggle, .search-page .filter-close, .search-page .filter-cancel { display: none; }
          .search-page .catalog-tools .search-sort { width:100%; align-items:center; }
          .search-page .catalog-tools .search-sort label { flex:1; min-width:0; }
          .search-page .catalog-tools .search-sort select { min-width:0; width:100%; }
        }
      `}</style>
      </noscript>
    </aside>
  );
}
