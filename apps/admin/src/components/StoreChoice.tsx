'use client';
import { useState, type AriaAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { publicStoreSlug, STORE_STATUS_LABEL } from '@kora/core';
import { Button, Dialog, Empty, Input, Select } from './ui';
import { normalized, storeSearch } from '@/lib/store-admin';

type Entry = { id: string; name: string; slug: string; kind: string; status: string };
type Props = {
  value: string;
  onChange: (id: string) => void;
  list: Entry[];
  optional?: string;
  activeOnly?: boolean;
  title?: string;
  className?: string;
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  'aria-describedby'?: string;
};
const slice = 24;
/** Retain native selects on short, unambiguous lists. The search sheet is
 * portaled outside its field and any outer form or sidebar. */
export function StoreChoice({
  value,
  onChange,
  list,
  optional,
  activeOnly,
  title = 'Tienda',
  className = '',
  ...attributes
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, search] = useState('');
  const [limit, show] = useState(slice);
  const chosen = list.find((row) => row.id === value);
  const disabled = (row: Entry) => activeOnly && row.status !== 'active';
  const display = (row: Entry) =>
    row.name + (activeOnly && row.kind === 'platform' ? ' (plataforma)' : '') + (disabled(row) ? ' · inactiva' : '');
  const plain =
    list.length <= 12 &&
    new Set(list.map((s) => normalized(s.name))).size === list.length &&
    list.every((s) => display(s).length < 27);
  if (plain && !open)
    return (
      <Select
        {...attributes}
        className={className}
        aria-label={title}
        title={chosen && display(chosen)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {optional !== undefined && <option value="">{optional}</option>}
        {list.map((row) => (
          <option key={row.id} value={row.id} disabled={disabled(row)}>
            {display(row)}
          </option>
        ))}
      </Select>
    );
  const label = chosen ? display(chosen) : optional || 'Elegir tienda';
  const duplicate = chosen && list.some((s) => s.id !== chosen.id && normalized(chosen.name) === normalized(s.name));
  const choose = (id: string) => {
    setOpen(false);
    if (value !== id) onChange(id);
  };
  const term = storeSearch(query);
  const entries = list.filter((s) => [s.name, s.slug, publicStoreSlug(s)].some((v) => normalized(v).includes(term)));
  return (
    <>
      <Button
        type="button"
        {...attributes}
        className={'flex w-full min-w-0 justify-between! px-3! py-2! text-left font-medium! ' + className}
        variant="secondary"
        aria-label={title + ' · ' + label + (chosen && duplicate ? ' · /tienda/' + publicStoreSlug(chosen) : '')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          search('');
          show(slice);
          setOpen(true);
        }}
      >
        <span className="min-w-0 wrap-anywhere">
          {label}
          {chosen && duplicate && <span className="block text-xs text-ink-3">/tienda/{publicStoreSlug(chosen)}</span>}
        </span>
        <ChevronDown size={18} aria-hidden className="shrink-0" />
      </Button>
      {open &&
        createPortal(
          <Dialog open title="Elegir tienda" onClose={() => setOpen(false)}>
            <div className="grid min-w-0 grid-cols-1 gap-2">
              <div className="sticky top-0 z-10 bg-surface pb-1">
                <Input
                  autoFocus
                  aria-label="Buscar una tienda"
                  placeholder="Nombre o enlace"
                  type="search"
                  value={query}
                  autoComplete="off"
                  onChange={(e) => {
                    search(e.target.value);
                    show(slice);
                    const scroller = e.target.closest('.panel-dialog-body')?.children[1];
                    if (scroller) scroller.scrollTop = 0;
                  }}
                />
                <div className="mt-1 flex min-h-8 flex-wrap items-center justify-between gap-x-3">
                  <span role="status" className="text-xs text-ink-3">
                    {entries.length === 1 ? '1 tienda' : entries.length + ' tiendas'}
                  </span>
                  {optional !== undefined && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-brand! px-1!"
                      onClick={() => choose('')}
                    >
                      {value ? 'Quitar selección' : optional}
                    </Button>
                  )}
                </div>
              </div>
              {entries.length ? (
                <ul className="divide-y divide-line">
                  {entries.slice(0, limit).map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        aria-pressed={value === s.id}
                        disabled={disabled(s)}
                        className="flex min-h-12 w-full items-center justify-between gap-2 rounded-lg px-2 py-3 text-left text-sm hover:bg-sunken aria-pressed:bg-sunken disabled:cursor-not-allowed disabled:text-ink-3"
                        onClick={() => choose(s.id)}
                      >
                        <span className="min-w-0 wrap-anywhere">
                          <b className="block">{s.name}</b>
                          <span className="text-xs text-ink-3">
                            /tienda/{publicStoreSlug(s)} · {STORE_STATUS_LABEL[s.status]}
                            {s.kind === 'platform' ? ' · Propia' : ''}
                          </span>
                        </span>
                        {value === s.id && <Check size={18} aria-hidden className="shrink-0 text-brand" />}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty
                  title="Sin coincidencias"
                  action={
                    <Button variant="secondary" type="button" onClick={() => search('')}>
                      Borrar búsqueda
                    </Button>
                  }
                />
              )}
              {entries.length > limit && (
                <Button variant="secondary" type="button" onClick={() => show(limit + slice)}>
                  Ver más tiendas
                </Button>
              )}
            </div>
          </Dialog>,
          document.body,
        )}
    </>
  );
}
