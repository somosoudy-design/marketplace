'use client';
import Link from 'next/link';
import { Check, ChevronDown, ChevronLeft, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Address } from '@kora/api';
import { addressSchema, addressDraft, cityOptions, changeRegion, deliveryPhone } from '@kora/core';
import { browser } from '@/lib/browser';
import { captureBuyerApi } from '@/lib/actor-api';
import { QueryError } from './buyer';
import './delivery.css';

const names = {
  recipient: 'Nombre de quien recibe',
  phone: 'Teléfono',
  region_code: 'Estado',
  city: 'Ciudad',
  line1: 'Dirección',
  label: 'Nombre de la dirección',
  municipality: 'Municipio',
  reference: 'Referencia de ubicación',
  id_document: 'Cédula o RIF',
} as const;
type Key = keyof typeof names;
const optional: Key[] = ['municipality', 'reference', 'id_document'];
const hints: Partial<Record<Key, string>> = {
  line1: 'Calle, casa o edificio y n.º',
  label: 'Casa, oficina…',
  phone: '0412 123 4567',
  id_document: 'V-12345678',
  reference: 'Punto de referencia cercano',
};

export function AddressEditor({
  buyerId,
  address,
  first,
  onDone,
  onCancel,
}: {
  buyerId: string;
  address?: Address;
  first?: boolean;
  onDone: (a: Address) => void;
  onCancel: () => void;
}) {
  const [initial] = useState(() => addressDraft(address, first));
  const [form, setForm] = useState(initial);
  const [suggest, showSuggestions] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const prefix = useId();
  const validation = addressSchema.safeParse({ ...form, phone: deliveryPhone(form.phone) });
  const errors = attempted && !validation.success ? validation.error.flatten().fieldErrors : {};
  const qc = useQueryClient();
  const regions = useQuery({ queryKey: ['regions'], queryFn: () => browser().api.account.regions() });
  const region = form.region_code;
  const cities = useQuery({
    queryKey: ['cities', region],
    queryFn: () => browser().api.account.cities(region),
    enabled: !!region,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  const suggestions = region ? cityOptions(cities.data ?? [], form.city, 4) : [];
  const details = useRef<HTMLDetailsElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const nextId = useRef<string | null>(null);
  const submitted = useRef(false);
  const discard = useRef<HTMLDialogElement>(null);
  const nextLink = useRef<HTMLAnchorElement | null>(null);
  const leaving = useRef(false);
  const modified = JSON.stringify(form) !== JSON.stringify(initial);
  const save = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async () => {
      if (!validation.success) throw new Error('Revisa los campos indicados antes de guardar.');
      if (!navigator.onLine) throw new Error('Sin conexión. Los cambios siguen aquí. Conéctate y vuelve a guardar.');
      const bound = await captureBuyerApi(buyerId);
      nextId.current ??= address?.id ?? crypto.randomUUID();
      await bound.assertCurrent();
      const result = await bound.api.account.saveBuyerAddress(buyerId, nextId.current, validation.data, address);
      await bound.assertCurrent();
      return result;
    },
    onSuccess: async (a) => {
      const key = ['addresses', buyerId];
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData<Address[]>(key, (current) => {
        const list = (current ?? []).filter((row) => row.id !== a.id);
        if (a.is_default) return [a, ...list.map((row) => (row.is_default ? { ...row, is_default: false } : row))];
        return [...list, a];
      });
      onDone(a);
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: () => {
      submitted.current = false;
      void qc.invalidateQueries({ queryKey: ['addresses', buyerId] });
    },
  });
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: 'nearest' });
  }, []);
  useEffect(() => {
    if (!modified || save.isSuccess) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    function guard(event: MouseEvent) {
      if (
        leaving.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const a = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (
        !(a instanceof HTMLAnchorElement) ||
        (a.target && a.target !== '_self') ||
        a.hasAttribute('download') ||
        a.origin !== window.location.origin
      )
        return;
      if (a.pathname === location.pathname && a.search === location.search) return;
      event.preventDefault();
      event.stopPropagation();
      if (save.isPending || discard.current?.open) return;
      nextLink.current = a;
      discard.current?.showModal();
    }
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', guard, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', guard, true);
    };
  }, [modified, save.isSuccess, save.isPending]);
  const regionBlocked = !regions.isSuccess || !regions.data?.length || regions.fetchStatus === 'paused';
  const busy = save.isPending;
  const field = (key: Key) => {
    const error = errors[key]?.[0],
      id = prefix + key,
      name = names[key] + (optional.includes(key) ? ' (opcional)' : '');
    const shared = {
      name: key,
      id,
      value: form[key],
      required: !optional.includes(key),
      disabled: busy,
      'aria-invalid': !!error,
      'aria-describedby': error ? id + '-msg' : undefined,
    };
    return (
      <div key={key} className={'delivery-control control-' + key}>
        <label htmlFor={id}>{name}</label>
        {key === 'region_code' ? (
          <select
            {...shared}
            autoComplete="address-level1"
            disabled={busy || regionBlocked}
            onChange={(e) => {
              setForm(changeRegion(form, e.target.value));
              showSuggestions(true);
            }}
          >
            <option value="">
              {regions.isPending && regions.fetchStatus !== 'paused' ? 'Cargando estados…' : 'Seleccionar estado'}
            </option>
            {regions.data?.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
        ) : key === 'line1' ? (
          <textarea
            {...shared}
            rows={2}
            placeholder={hints.line1}
            maxLength={200}
            autoComplete="street-address"
            onChange={(e) => setForm({ ...form, line1: e.target.value })}
          />
        ) : (
          <input
            {...shared}
            placeholder={hints[key]}
            maxLength={
              key === 'label' ? 40 : key === 'city' || key === 'municipality' ? 80 : key === 'reference' ? 200 : 120
            }
            type={key === 'phone' ? 'tel' : 'text'}
            autoComplete={
              key === 'recipient' ? 'name' : key === 'phone' ? 'tel' : key === 'city' ? 'address-level2' : 'off'
            }
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        )}
        {error && (
          <span id={id + '-msg'} className="error">
            {error}
          </span>
        )}
        {key === 'city' && suggest && suggestions.length > 0 && (
          <div className="city-choices" role="group" aria-label="Ciudades sugeridas">
            {suggestions.map((c) => (
              <button
                type="button"
                disabled={busy}
                key={c.name}
                onClick={() => {
                  setForm({ ...form, city: c.name });
                  document.getElementById(prefix + 'line1')?.focus();
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };
  return (
    <form
      method="post"
      className="commerce-form delivery-form"
      noValidate
      onFocusCapture={(e) => showSuggestions(!!e.target.closest('.control-city'))}
      onSubmit={(e) => {
        e.preventDefault();
        if (submitted.current || busy || regionBlocked) return;
        setAttempted(true);
        if (!validation.success) {
          const key = String(validation.error.issues[0]?.path[0]) as Key;
          if (optional.includes(key) && details.current) details.current.open = true;
          const control = e.currentTarget.elements.namedItem(key);
          if (control instanceof HTMLElement) control.focus();
          return;
        }
        submitted.current = true;
        save.mutate();
      }}
    >
      <h2 tabIndex={-1} ref={title}>
        {address ? 'Editar dirección' : 'Nueva dirección'}
      </h2>
      <div className="form-grid">
        {field('recipient')}
        {field('phone')}
        {field('region_code')}
        {field('city')}
        {field('line1')}
        {field('label')}
      </div>
      <details
        className="address-extras"
        ref={details}
        open={!!(initial.municipality || initial.reference || initial.id_document)}
      >
        <summary>
          Municipio, referencia y documento <ChevronDown size={17} aria-hidden />
        </summary>
        <div className="form-grid">{optional.map(field)}</div>
      </details>
      {!first && !address?.is_default && (
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.is_default}
            disabled={busy}
            onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
          />
          Usar como dirección principal
        </label>
      )}
      {regions.isError && <QueryError error={regions.error} retry={() => regions.refetch()} />}
      {regions.isSuccess && !regions.data.length && (
        <p className="notice" role="status">
          No se cargaron los estados.{' '}
          <button className="text-button" type="button" onClick={() => void regions.refetch()}>
            Volver a intentar
          </button>
        </p>
      )}
      {regions.fetchStatus === 'paused' && (
        <p role="status" className="notice">
          Sin conexión. Podrás guardar cuando se actualicen los estados.
        </p>
      )}
      {attempted && !validation.success && (
        <p role="alert" className="error">
          Revisa los campos indicados antes de guardar.
        </p>
      )}
      {save.isError && (
        <p role="alert" className="error">
          {save.error.message}
        </p>
      )}
      <div className="form-actions">
        <button className="button" disabled={busy || regionBlocked}>
          {busy ? 'Guardando…' : 'Guardar dirección'}
        </button>
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() => {
            nextLink.current = null;
            if (modified) discard.current?.showModal();
            else onCancel();
          }}
        >
          Cancelar
        </button>
      </div>
      <dialog className="address-confirm" ref={discard} aria-labelledby={prefix + '-discard'}>
        <h3 id={prefix + '-discard'}>¿Descartar los cambios?</h3>
        <p>Los datos sin guardar se perderán.</p>
        <div className="form-actions">
          <button type="button" className="button" onClick={() => discard.current?.close()}>
            Seguir editando
          </button>
          <button
            className="text-button"
            type="button"
            onClick={() => {
              const a = nextLink.current;
              if (!a) {
                onCancel();
                return;
              }
              discard.current?.close();
              if (!a.isConnected) return;
              leaving.current = true;
              try {
                a.click();
              } finally {
                leaving.current = false;
              }
            }}
          >
            Descartar
          </button>
        </div>
      </dialog>
    </form>
  );
}
export function Addresses({ buyerId }: { buyerId: string }) {
  const data = useQuery({
    queryKey: ['addresses', buyerId],
    queryFn: () => browser().api.account.addressesForBuyer(buyerId),
  });
  const qc = useQueryClient();
  const [editor, setEditor] = useState<Address | 'new' | null>(null);
  const [removeTarget, setTarget] = useState<Address | null>(null);
  const [feedback, notice] = useState('');
  const modal = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const remove = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async (address: Address) => {
      if (!navigator.onLine) throw new Error('Sin conexión. Vuelve a intentarlo cuando te conectes.');
      const bound = await captureBuyerApi(buyerId);
      await bound.assertCurrent();
      await bound.api.account.removeBuyerAddress(buyerId, address);
      await bound.assertCurrent();
    },
    onSuccess: () => {
      modal.current?.close();
      notice('Dirección eliminada');
      title.current?.focus({ preventScroll: true });
    },
    onSettled: async () => {
      busy.current = false;
      await qc.invalidateQueries({ queryKey: ['addresses', buyerId] });
    },
  });
  const blocked = !data.isSuccess || data.fetchStatus === 'paused' || remove.isPending;
  function edit(next: Address | 'new') {
    notice('');
    setEditor(next);
  }
  const finish = (result?: Address) => {
    setEditor(null);
    if (result) notice('Dirección guardada');
    title.current?.focus({ preventScroll: true });
  };
  return (
    <div className="wrap commerce-page address-book">
      <Link href="/cuenta" prefetch={false} className="text-link">
        <ChevronLeft size={17} aria-hidden />
        Mi cuenta
      </Link>
      <div className="section-heading">
        <h1 ref={title} tabIndex={-1}>
          Mis direcciones
        </h1>
        {!editor && (
          <button className="button" disabled={blocked} onClick={() => edit('new')}>
            <Plus size={18} aria-hidden />
            Agregar dirección
          </button>
        )}
      </div>
      {feedback && (
        <div role="status" className="address-feedback">
          <Check size={17} aria-hidden />
          {feedback}
        </div>
      )}
      {data.fetchStatus === 'paused' && (
        <p className="notice" role="status">
          Sin conexión. Actualizaremos tus direcciones al reconectar.
        </p>
      )}
      {data.isPending && data.fetchStatus !== 'paused' && <p role="status">Cargando direcciones…</p>}
      {data.isError && <QueryError error={data.error} retry={() => data.refetch()} />}
      {editor ? (
        <AddressEditor
          buyerId={buyerId}
          address={editor === 'new' ? undefined : editor}
          first={!data.data?.some((a) => a.id !== (editor === 'new' ? null : editor.id))}
          onDone={finish}
          onCancel={() => finish()}
        />
      ) : (
        <div className="address-list">
          {data.data?.length === 0 && <p>Añade una dirección para consultar las opciones de entrega.</p>}
          {data.data?.map((a) => (
            <article key={a.id} className="address-row">
              <div className="address-lines">
                <h2>
                  <MapPin aria-hidden size={18} />
                  <span>{a.label}</span>
                  {a.is_default && <span className="address-primary">Principal</span>}
                </h2>
                <p>
                  {a.line1}, {a.city}
                </p>
                <p className="delivery-person">
                  {a.recipient} <span className="address-phone">{a.phone}</span>
                </p>
              </div>
              <div className="form-actions">
                <button
                  className="button secondary"
                  disabled={blocked}
                  aria-label={'Editar dirección ' + a.label}
                  onClick={() => edit(a)}
                >
                  <Pencil size={16} aria-hidden />
                  Editar
                </button>
                <button
                  className="text-button"
                  disabled={blocked}
                  aria-label={'Eliminar dirección ' + a.label}
                  onClick={() => {
                    remove.reset();
                    notice('');
                    setTarget(a);
                    modal.current?.showModal();
                  }}
                >
                  <Trash2 size={16} aria-hidden />
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <dialog
        className="address-confirm"
        ref={modal}
        aria-labelledby="address-remove-title"
        onCancel={(e) => {
          if (remove.isPending) e.preventDefault();
        }}
        onClose={() => setTarget(null)}
      >
        {removeTarget && (
          <>
            <h2 id="address-remove-title">¿Eliminar {removeTarget.label}?</h2>
            <p>
              {removeTarget.line1}, {removeTarget.city}
            </p>
            <p>
              Tus pedidos anteriores conservan la dirección de compra.
              {removeTarget.is_default && (data.data?.length ?? 0) > 1
                ? ' La dirección más reciente que quede pasará a ser la principal.'
                : null}
            </p>
            {remove.isError && (
              <p role="alert" className="error">
                {remove.error.message}
              </p>
            )}
            <div className="form-actions">
              <button
                className="button secondary"
                type="button"
                disabled={remove.isPending}
                onClick={() => modal.current?.close()}
              >
                {remove.isError ? 'Volver a la lista' : 'Cancelar'}
              </button>
              {!remove.isError && (
                <button
                  type="button"
                  className="button address-remove"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (!busy.current) {
                      busy.current = true;
                      remove.mutate(removeTarget);
                    }
                  }}
                >
                  {remove.isPending ? 'Eliminando…' : 'Eliminar dirección'}
                </button>
              )}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
