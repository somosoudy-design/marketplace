'use client';

import {
  isCurrentProfile,
  preferenceValue,
  saveBuyerPreference,
  PreferenceError,
  type PreferenceName,
} from '@kora/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bell, ChevronRight, CircleCheck, History, Mail, ShieldCheck, Sparkles, UserRoundMinus } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { captureBuyerApi } from '@/lib/actor-api';
import { Buyer } from './buyer';
import { ManageOpinionBlocks } from './review-safety';
import './buyer-preferences.css';

const choices = [
  {
    id: 'push',
    title: 'Avisos de la app',
    Icon: Bell,
    description:
      'Pagos, envíos y reclamos. Activa también los permisos en cada teléfono.',
  },
  {
    id: 'marketing',
    title: 'Novedades por correo',
    Icon: Mail,
    description: 'Recibe ofertas y lanzamientos de MAYAMI.',
  },
  {
    id: 'personalized',
    title: 'Recomendaciones personalizadas',
    Icon: Sparkles,
    description: 'Ordena las sugerencias de la app según lo que ves y compras.',
  },
] as const;
const observe = (fn: () => void) => {
  window.addEventListener('online', fn);
  window.addEventListener('offline', fn);
  return () => {
    window.removeEventListener('online', fn);
    window.removeEventListener('offline', fn);
  };
};
type Request = PreferenceName | 'history';
type Message = { field: Request; body: string; error?: boolean; refresh?: boolean };

export function BuyerPreferences() {
  return <Buyer>{(id) => <Settings id={id} />}</Buyer>;
}

function Settings({ id }: { id: string }) {
  const online = useSyncExternalStore(
    observe,
    () => navigator.onLine,
    () => true,
  );
  const qc = useQueryClient();
  const key = ['buyer-preferences', id];
  const profile = useQuery({
    queryKey: key,
    retry: false,
    staleTime: 0,
    queryFn: async () => {
      const bound = await captureBuyerApi(id);
      const current = await bound.api.account.profile(id);
      await bound.assertCurrent();
      if (!isCurrentProfile(current, id)) throw new PreferenceError('missing');
      return current;
    },
  });
  const [busy, setBusy] = useState<Request>();
  const [message, setMessage] = useState<Message>();
  const confirmation = useRef<HTMLDialogElement>(null);
  const historyButton = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const disabled = !online || !!busy || profile.isFetching || profile.isError || !!message?.refresh;
  const current = profile.data;
  const update = async (field: Request, value = false) => {
    if (pending.current || !current || disabled || !navigator.onLine) return;
    pending.current = true;
    setBusy(field);
    setMessage(undefined);
    try {
      const bound = await captureBuyerApi(id);
      if (!alive.current) return;
      if (field === 'history') {
        await bound.api.account.clearActivity();
        await bound.assertCurrent();
      } else {
        const saved = await saveBuyerPreference(bound, id, current, field, value);
        if (!alive.current) return;
        await qc.cancelQueries({ queryKey: key });
        await bound.assertCurrent();
        if (alive.current) qc.setQueryData(key, saved);
      }
      if (alive.current)
        setMessage({ field, body: field === 'history' ? 'Historial borrado.' : 'Preferencia guardada.' });
    } catch (cause) {
      if (!alive.current) return;
      const body =
        field === 'history'
          ? 'No pudimos confirmar si se borró el historial. No repetimos la solicitud.'
          : cause instanceof PreferenceError
            ? cause.message
            : 'No pudimos comprobar el cambio. Actualiza antes de intentarlo de nuevo.';
      setMessage({ field, error: true, body, refresh: field !== 'history' });
    } finally {
      pending.current = false;
      if (alive.current) {
        setBusy(undefined);
        if (field === 'history') confirmation.current?.close();
      }
    }
  };
  const refresh = async () => {
    if (!online || pending.current || profile.isFetching) return;
    const response = await profile.refetch();
    if (alive.current && response.isSuccess) setMessage(undefined);
  };
  const feedback = (field: Request) => (
    <div aria-live="polite" className="preference-feedback">
      {busy === field ? (
        field === 'history' ? (
          'Borrando…'
        ) : (
          'Guardando…'
        )
      ) : message?.field === field ? (
        <>
          <span className={message.error ? 'preference-failure' : 'preference-saved'}>
            {!message.error && <CircleCheck size={15} aria-hidden="true" />}
            {message.body}
          </span>
          {message.refresh && (
            <button
              type="button"
              className="button secondary"
              onClick={refresh}
              disabled={!online || profile.isFetching}
            >
              Actualizar preferencias
            </button>
          )}
        </>
      ) : null}
    </div>
  );

  return (
    <div className="wrap preferences-page">
      <Link prefetch={false} className="preferences-back" href="/cuenta">
        <ArrowLeft size={17} />
        Mi cuenta
      </Link>
      <h1>Preferencias y privacidad</h1>
      {!online && (
        <p className="notice" role="status">
          Estás sin conexión. Vuelve a conectarte para cambiar tus preferencias.
        </p>
      )}
      {profile.isError ? (
        <section className="notice error" role="alert">
          <p>No pudimos cargar tus preferencias. Conservamos los ajustes de tu cuenta.</p>
          <button className="button secondary" disabled={!online || profile.isFetching} onClick={refresh}>
            Volver a intentar
          </button>
        </section>
      ) : current ? (
        <section className="preferences-list" aria-label="Tus preferencias" aria-busy={!!busy}>
          {choices.map(({ id: field, title, description, Icon }) => {
            const value = preferenceValue(current, field);
            return (
              <div key={field} className="preference-row">
                <button
                  className="preference-toggle"
                  type="button"
                  role="switch"
                  aria-checked={value}
                  aria-labelledby={'label-' + field}
                  aria-describedby={'detail-' + field}
                  aria-disabled={disabled || value === undefined}
                  onClick={() => {
                    if (value !== undefined) void update(field, !value);
                  }}
                >
                  <Icon size={21} aria-hidden="true" />
                  <span>
                    <strong id={'label-' + field}>{title}</strong>
                    <span id={'detail-' + field}>{description}</span>
                  </span>
                  {value === undefined ? null : <span aria-hidden="true" className="preference-track" />}
                </button>
                {value === undefined && <p role="status">No pudimos leer este ajuste.</p>}
                {feedback(field)}
              </div>
            );
          })}
          <div className="preference-history">
            <div>
              <strong>Historial de navegación</strong>
              <p>Borra las visitas y la actividad que usamos para sugerirte productos.</p>
            </div>
            <button
              type="button"
              className="button secondary"
              disabled={disabled}
              ref={historyButton}
              onClick={() => confirmation.current?.showModal()}
            >
              <History size={17} /> Borrar historial
            </button>
            {feedback('history')}
          </div>
        </section>
      ) : online ? (
        <p className="notice" role="status">
          Cargando preferencias…
        </p>
      ) : null}
      <section className="preferences-help" aria-label="Cuenta y datos">
        <ManageOpinionBlocks actor={id} />
        <Link prefetch={false} href="/privacidad">
          <ShieldCheck size={19} />
          Política de privacidad
          <ChevronRight size={16} />
        </Link>
        <Link prefetch={false} href="/eliminar-cuenta">
          <UserRoundMinus size={19} />
          Eliminar cuenta y datos
          <ChevronRight size={16} />
        </Link>
      </section>
      <dialog
        ref={confirmation}
        onClose={() =>
          requestAnimationFrame(() => {
            if (!confirmation.current?.open) historyButton.current?.focus({ preventScroll: true });
          })
        }
        aria-labelledby="history-heading"
        aria-describedby="history-body"
        className="preferences-dialog"
        onCancel={(e) => {
          if (pending.current) e.preventDefault();
        }}
      >
        <h2 id="history-heading">¿Borrar tu historial?</h2>
        <p id="history-body">
          Se eliminará la actividad de navegación de tu cuenta. Conservarás tus pedidos, favoritos y carrito. Esta
          acción no se puede deshacer.
        </p>
        {!online && <p role="status">Necesitas conexión para continuar.</p>}
        <div>
          <button className="button secondary" disabled={!!busy} onClick={() => confirmation.current?.close()}>
            Conservar historial
          </button>
          <button className="button" disabled={disabled} onClick={() => void update('history')}>
            {busy ? 'Borrando…' : 'Sí, borrar historial'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
