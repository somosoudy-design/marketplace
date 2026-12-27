'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Ban,
  ChevronRight,
  CircleCheck,
  Ellipsis,
  Flag,
  MessageSquareWarning,
  ShieldCheck,
  Store,
  UserRound,
  X,
} from 'lucide-react';
import Link from 'next/link';
import {
  reportLabels,
  reviewChoices,
  reviewControlKey,
  reviewProblem,
  reviewReasons,
  type PublicReview,
  type ReviewSource,
  type UgcBlock,
  type UgcReason,
  type UgcTarget,
} from '@kora/api';
import { listenToVisibility, reviewActions, reviewVisibilityChanged } from '@/lib/review-actions';
import './review-safety.css';

type Origin = { trigger: HTMLButtonElement; marker?: string; url: string };
export type OpinionMenu = Origin & { source: ReviewSource; review: PublicReview; name: string };
const prefs = '/cuenta/preferencias';

function openHere(trigger: HTMLButtonElement): Origin {
  const panel: Origin = { trigger, url: location.href };
  try {
    const marker = crypto.randomUUID();
    history.pushState({ mayamiOpinion: marker }, '', location.href);
    panel.marker = marker;
  } catch {
    /* The close control stays available in restricted browsers. */
  }
  return panel;
}

export function ReviewOptions({
  review,
  source,
  name,
  open,
}: {
  review: PublicReview;
  source: ReviewSource;
  name: string;
  open: (choice: OpinionMenu) => void;
}) {
  if (!reviewChoices(review, source)) return null;
  const label = source === 'reply' ? 'Opciones de la respuesta de ' : 'Opciones de la opinión de ';
  return (
    <button
      className="review-options"
      type="button"
      aria-haspopup="dialog"
      aria-label={label + name}
      onClick={(event) => open({ ...openHere(event.currentTarget), review, source, name })}
    >
      <Ellipsis size={20} aria-hidden="true" />
    </button>
  );
}

type FrameProps = { origin: Origin; close: () => void };
function SafetyDialog({
  origin,
  close,
  title,
  busy,
  back,
  children,
}: FrameProps & { title: string; busy: boolean; back?: () => void; children: ReactNode }) {
  const el = useRef<HTMLDialogElement>(null);
  const label = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const node = el.current!;
    node.showModal();
    return () => {
      node.close();
      if (location.href === origin.url) {
        if (origin.trigger.isConnected) origin.trigger.focus({ preventScroll: true });
        else document.getElementById('product-reviews-heading')?.focus({ preventScroll: true });
      }
    };
  }, [origin]);
  useLayoutEffect(() => {
    label.current?.focus({ preventScroll: true });
    if (el.current) el.current.scrollTop = 0;
  }, [title]);
  // The app router may render while dispatching popstate. Keep this listener
  // stable until the sheet closes, including for a guest without a status query.
  const closeRef = useRef(close);
  useLayoutEffect(() => { closeRef.current = close; }, [close]);
  useLayoutEffect(() => {
    const pop = (event: PopStateEvent) => {
      if (!origin.marker || event.state?.mayamiOpinion !== origin.marker) closeRef.current();
    };
    window.addEventListener('popstate', pop, true);
    return () => window.removeEventListener('popstate', pop, true);
  }, [origin]);
  return (
    <dialog
      className="opinion-controls"
      ref={el}
      aria-labelledby="opinion-controls-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) (back ?? close)();
      }}
    >
      <header>
        {back && (
          <button
            type="button"
            className="review-options"
            disabled={busy}
            onClick={back}
            aria-label="Volver a las opciones"
          >
            <ArrowLeft size={19} />
          </button>
        )}
        <h2 ref={label} tabIndex={-1} id="opinion-controls-title">
          {title}
        </h2>
        <button type="button" className="review-options" disabled={busy} onClick={close} aria-label="Cerrar">
          <X size={20} />
        </button>
      </header>
      <div className="opinion-controls-body">{children}</div>
    </dialog>
  );
}
function dismiss(origin: Origin, close: () => void) {
  close();
  if (origin.marker && history.state?.mayamiOpinion === origin.marker && location.href === origin.url) history.back();
}
function useBlocks(actor: string | null) {
  return useQuery({
    queryKey: reviewControlKey(actor ?? ''),
    enabled: !!actor,
    queryFn: () => reviewActions.blocks(actor!),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}
function Access({ query }: { query: ReturnType<typeof useBlocks> }) {
  if (query.fetchStatus === 'paused') return <p role="status">Se necesita conexión para consultar estas opciones.</p>;
  if (query.isError)
    return (
      <>
        <p role="alert">{reviewProblem(query.error, 'status')}</p>
        <button
          className="button secondary"
          disabled={query.isFetching}
          type="button"
          onClick={() => void query.refetch()}
        >
          Volver a intentar
        </button>
      </>
    );
  return <p role="status">Consultando opciones…</p>;
}

export function OpinionControls({
  menu,
  actor,
  login,
  fresh,
  close,
}: {
  menu: OpinionMenu;
  actor: string | null;
  login: string;
  fresh: boolean;
  close: () => void;
}) {
  const qc = useQueryClient();
  const { review, source, name } = menu;
  const choice = reviewChoices(review, source)!;
  const q = useBlocks(actor);
  const [target, setTarget] = useState<UgcTarget | 'block' | null>(null);
  const [reason, choose] = useState<UgcReason | ''>('');
  const [detail, describe] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<'block' | 'report' | null>(null);
  const lock = useRef(false);
  const saved = actor && target && target !== 'block' ? reviewActions.pending(actor, review.id, target) : undefined;
  const allowed = !!actor && fresh && q.isSuccess && q.fetchStatus === 'idle' && !busy;
  const label = source === 'reply' ? 'Respuesta de ' : 'Opinión de ';
  const title = done
    ? done === 'block'
      ? 'Bloqueo aplicado'
      : 'Denuncia recibida'
    : target === 'block'
      ? choice.block
      : target
        ? reportLabels[target]
        : 'Opciones';
  const note = source === 'reply' ? review.reply_body : review.body;
  const finish = () => dismiss(menu, close);
  const pick = (next: typeof target) => {
    const pending = actor && next && next !== 'block' ? reviewActions.pending(actor, review.id, next) : null;
    setError('');
    setTarget(next);
    choose(pending?.reason ?? '');
    describe(pending?.detail ?? '');
  };
  async function apply() {
    if (!target || !actor || lock.current || !allowed || (!reason && target !== 'block')) return;
    if (!navigator.onLine) {
      setError('Vuelve a conectarte para continuar.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      if (target === 'block') {
        await reviewActions.block(actor, review, source);
        setDone('block');
      } else if (reason) {
        await reviewActions.report(actor, review, target, { reason, detail });
        setDone('report');
      }
    } catch (e) {
      setError(reviewProblem(e, target === 'block' ? 'block' : 'report'));
    } finally {
      if (target === 'block') {
        reviewVisibilityChanged(qc, actor);
      }
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <SafetyDialog
      origin={menu}
      title={title}
      close={finish}
      busy={busy}
      back={target && !done ? () => pick(null) : undefined}
    >
      {done ? (
        <>
          <div className="opinion-confirmed">
            <CircleCheck size={28} aria-hidden="true" />
            <p>
              {done === 'block'
                ? source === 'reply'
                  ? 'Ya no verás las respuestas de esta tienda.'
                  : 'Ya no verás las opiniones de esta persona.'
                : 'MAYAMI recibió tu denuncia. Gracias por ayudarnos a cuidar la comunidad.'}
            </p>
          </div>
          {done === 'block' && (
            <Link className="opinion-settings" href={prefs} replace prefetch={false}>
              Gestionar bloqueos <ChevronRight size={17} />
            </Link>
          )}
          <button className="button" type="button" onClick={finish}>
            Listo
          </button>
        </>
      ) : (
        <>
          <div className="opinion-context">
            <strong>
              {label}
              {name}
            </strong>
            <span>{note || 'Solo calificación'}</span>
          </div>
          {!actor ? (
            <>
              <p>
                Inicia sesión para denunciar contenido o bloquear a quien lo publicó. Después podrás volver a estas
                opiniones.
              </p>
              <Link className="button" replace prefetch={false} href={login}>
                Iniciar sesión
              </Link>
            </>
          ) : !fresh && !busy ? (
            <>
              <p role="status">
                {error || 'La opinión cambió o se está actualizando. Comprueba la versión actual antes de continuar.'}
              </p>
              <button className="button secondary" type="button" onClick={finish}>
                Volver a las opiniones
              </button>
            </>
          ) : !q.data ? (
            <Access query={q} />
          ) : !target ? (
            <div className="opinion-actions">
              <button type="button" onClick={() => pick(source)}>
                <MessageSquareWarning />
                {reportLabels[source]}
                <ChevronRight />
              </button>
              <button type="button" onClick={() => pick(choice.author)}>
                <Flag />
                {reportLabels[choice.author]}
                <ChevronRight />
              </button>
              <button type="button" onClick={() => pick('block')}>
                <Ban />
                {choice.block}
                <ChevronRight />
              </button>
            </div>
          ) : (
            <>
              {target === 'block' ? (
                <p>{choice.description} Podrás deshacerlo en Preferencias y privacidad.</p>
              ) : (
                <>
                  <label>
                    Motivo
                    <select
                      value={reason}
                      onChange={(e) => choose(e.target.value as UgcReason | '')}
                      disabled={busy || !!saved}
                    >
                      <option value="">Elige un motivo</option>
                      {reviewReasons.map(([id, text]) => (
                        <option key={id} value={id}>
                          {text}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Detalles <span>(opcional)</span>
                    <textarea
                      value={detail}
                      rows={3}
                      maxLength={1000}
                      placeholder="¿Qué sucedió?"
                      onChange={(e) => describe(e.target.value)}
                      readOnly={busy || !!saved}
                    />
                    <small>
                      Evita incluir datos personales. <span>{detail.length} / 1000</span>
                    </small>
                  </label>
                </>
              )}
              {q.isError || q.fetchStatus === 'paused' ? <Access query={q} /> : null}
              {error ? (
                <p className="opinion-error" role="alert">
                  {error}
                </p>
              ) : saved && !busy ? (
                <p role="status">Quedó un envío sin confirmar. Puedes reintentar la misma denuncia.</p>
              ) : null}
              <button
                type="button"
                className="button"
                disabled={!allowed || (target !== 'block' && !reason)}
                onClick={apply}
              >
                {busy
                  ? 'Un momento…'
                  : target === 'block'
                    ? choice.block
                    : saved
                      ? 'Reintentar envío'
                      : 'Enviar denuncia'}
              </button>
              {target === 'block' && (
                <button type="button" className="button secondary" disabled={busy} onClick={() => pick(null)}>
                  Cancelar
                </button>
              )}
            </>
          )}
        </>
      )}
    </SafetyDialog>
  );
}

export function ManageOpinionBlocks({ actor }: { actor: string }) {
  const [open, setOpen] = useState<Origin | null>(null);
  return (
    <>
      <button
        type="button"
        className="manage-opinion-blocks"
        aria-haspopup="dialog"
        onClick={(e) => setOpen(openHere(e.currentTarget))}
      >
        <Ban size={19} />
        Bloqueos de opiniones
        <ChevronRight size={16} />
      </button>
      {open && <BlockedList origin={open} actor={actor} close={() => setOpen(null)} />}
    </>
  );
}

function BlockedList({ actor, origin, close }: FrameProps & { actor: string }) {
  const q = useBlocks(actor);
  const qc = useQueryClient();
  const [chosen, setChosen] = useState<UgcBlock | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => listenToVisibility(qc, actor), [qc, actor]);
  const finish = () => dismiss(origin, close);
  async function undo() {
    if (!chosen || lock.current || !q.isSuccess || q.fetchStatus !== 'idle') return;
    if (!navigator.onLine) {
      setError('Vuelve a conectarte para continuar.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await reviewActions.unblock(actor, chosen);
      setNotice('Bloqueo retirado.');
    } catch (e) {
      setError(reviewProblem(e, 'unblock'));
    } finally {
      lock.current = false;
      setBusy(false);
      setChosen(null);
      reviewVisibilityChanged(qc, actor);
    }
  }
  return (
    <SafetyDialog
      origin={origin}
      title={chosen ? 'Retirar bloqueo' : 'Bloqueos de opiniones'}
      busy={busy}
      close={finish}
      back={chosen ? () => setChosen(null) : undefined}
    >
      {notice && (
        <p role="status" className="opinion-confirmed">
          <CircleCheck size={20} />
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="opinion-error">
          {error}
        </p>
      )}
      {q.isError || !q.data || q.fetchStatus === 'paused' ? (
        <Access query={q} />
      ) : chosen ? (
        <>
          <div className="opinion-context">
            <strong>{chosen.label}</strong>
            <span>{chosen.kind === 'store' ? 'Tienda' : 'Comprador'}</span>
          </div>
          <p>
            {chosen.kind === 'store'
              ? 'Volverás a ver las respuestas de esta tienda.'
              : 'Volverás a ver las opiniones de esta persona.'}
          </p>
          <button type="button" className="button" onClick={undo} disabled={busy || q.isFetching}>
            {busy ? 'Un momento…' : 'Retirar bloqueo'}
          </button>
          <button type="button" className="button secondary" disabled={busy} onClick={() => setChosen(null)}>
            Cancelar
          </button>
        </>
      ) : q.data.length ? (
        <>
          <p>Elige un bloqueo para volver a ver las opiniones o respuestas.</p>
          <div className="opinion-actions">
            {q.data.map((b) => {
              const Icon = b.kind === 'store' ? Store : UserRound;
              return (
                <button
                  type="button"
                  key={b.id}
                  disabled={q.isFetching}
                  onClick={() => {
                    setNotice('');
                    setError('');
                    setChosen(b);
                  }}
                >
                  <Icon />
                  <span>
                    {b.label}
                    <small>{b.kind === 'store' ? 'Respuestas de tienda' : 'Opiniones de comprador'}</small>
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="opinion-confirmed">
            {!notice && <ShieldCheck size={24} />}
            <p>No tienes bloqueos de opiniones.</p>
          </div>
          <p>Puedes bloquear autores o respuestas desde las opciones de cada opinión.</p>
        </>
      )}
      {!chosen && (
        <button type="button" className="button secondary" onClick={finish}>
          Listo
        </button>
      )}
    </SafetyDialog>
  );
}
