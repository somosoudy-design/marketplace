'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, CircleHelp, MessageCircle, RotateCw, X } from 'lucide-react';
import { CLAIM_REASON_LABEL } from '@kora/core';
import {
  buyerCaseIndex,
  buyerCaseLabel,
  buyerCaseView,
  buyerConversation,
  caseIsActive,
  canReportDelivery,
  caseUnknown,
  reconcileBuyerText,
  currentBuyerCase,
  interventionAvailable,
  replyDeadline,
  submitBuyerCase,
  validClaimReason,
  validClaimText,
  type BuyerCaseIntent,
  type BuyerCaseView,
} from '@kora/api';
import { captureBuyerApi } from '@/lib/actor-api';
import { QueryError } from './buyer';
import './buyer-claim.css';

type DeliveryRef = { buyerId: string; orderId: string; deliveryId: string };
const indexKey = (buyer: string, order: string) => ['delivery-cases', buyer, order] as const;
const when = (time: string | number) =>
  new Intl.DateTimeFormat('es-VE', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Caracas',
  }).format(new Date(time));

export function BuyerCaseAccess(props: DeliveryRef & { orderStatus: string; deliveryStatus: string }) {
  const { buyerId, orderId, deliveryId } = props;
  const [selected, setSelected] = useState<string | null>(null);
  const consumed = useRef('');
  const index = useQuery({
    queryKey: indexKey(buyerId, orderId),
    gcTime: 0,
    staleTime: 15_000,
    retry: false,
    queryFn: async () => buyerCaseIndex(await captureBuyerApi(buyerId), buyerId, orderId),
  });
  const current = currentBuyerCase(index.data ?? [], deliveryId);
  const available = canReportDelivery(props.deliveryStatus, props.orderStatus);
  useEffect(() => {
    const follow = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#reclamo-') || hash === consumed.current) return;
      const hit = index.data?.find((item) => item.fulfillment_id === deliveryId && '#reclamo-' + item.id === hash);
      if (hit) {
        consumed.current = hash;
        setSelected(hit.id);
      }
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [index.data, deliveryId]);
  if (!current && !available && !index.isError && selected === null) return null;
  function close() {
    setSelected(null);
    if (consumed.current && window.location.hash === consumed.current)
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    consumed.current = '';
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="case-access"
        onClick={() => setSelected(current?.id ?? '')}
      >
        {current ? <MessageCircle size={18} aria-hidden /> : <CircleHelp size={18} aria-hidden />}
        <span>
          {current ? 'Reclamo ' + current.number : index.isError ? 'Consultar reclamos' : 'Reportar un problema'}
          {current ? <small>{buyerCaseLabel[current.status]}</small> : null}
        </span>
        <ChevronRight className="case-chevron" size={16} aria-hidden />
      </button>
      {selected !== null ? <CaseSheet {...props} selected={selected} close={close} /> : null}
    </>
  );
}

type ConfirmMode = 'discard' | 'escalate' | 'block' | null;
type SheetProps = DeliveryRef & { selected: string; close: () => void };

function CaseSheet({ buyerId, orderId, deliveryId, selected, close }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const exitButton = useRef<HTMLButtonElement>(null);
  const terms = useRef<HTMLInputElement>(null);
  const oldMessages = useRef<NonNullable<Awaited<ReturnType<typeof buyerConversation>>>['messages']>([]);
  const sending = useRef(false);
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [agreed, setAgreed] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmMode>(null);
  const [checking, setChecking] = useState(false);
  const [savedDraft, setSavedDraft] = useState('');
  const [creating, setCreating] = useState(false);
  const [flash, setFlash] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [selectedId, choose] = useState(selected);
  const dirty = !!text.trim() || !!reason || !!savedDraft;
  const view = useQuery({
    queryKey: ['buyer-delivery', buyerId, orderId, deliveryId],
    enabled: !!buyerId,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: !dirty && !confirmation,
    refetchOnReconnect: !dirty && !confirmation,
    refetchInterval: (query) =>
      !dirty && !confirmation && query.state.data?.current && caseIsActive(query.state.data.current.status)
        ? 30_000
        : false,
    queryFn: async () => buyerCaseView(await captureBuyerApi(buyerId), buyerId, deliveryId, orderId),
  });
  const record = view.data;
  const current = record?.current;
  const item = selectedId ? record?.cases.find((c) => c.id === selectedId) : current;
  const composing = !!record?.canOpen && (creating || !current) && (!selectedId || !!item);
  const active = !!item && caseIsActive(item.status) && item.id === current?.id;
  const messages = useQuery({
    queryKey: ['buyer-conversation', buyerId, item?.id],
    enabled: !!item && !composing,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchInterval: active && !confirmation && !dirty ? 30_000 : false,
    refetchOnWindowFocus: !dirty && !confirmation,
    refetchOnReconnect: !dirty && !confirmation,
    queryFn: async () => buyerConversation(await captureBuyerApi(buyerId), item!, buyerId),
  });
  const control = messages.data?.controls;
  const policy = useQuery({
    queryKey: ['buyer-claim-policy', buyerId],
    enabled: active || composing,
    retry: false,
    gcTime: 0,
    queryFn: async () => {
      const bound = await captureBuyerApi(buyerId);
      const result = await bound.api.ugc.status();
      await bound.assertCurrent();
      return result;
    },
  });
  const hours = useQuery({
    queryKey: ['case-response-window', buyerId],
    enabled: active && item?.status === 'open',
    retry: false,
    queryFn: async () => {
      const bound = await captureBuyerApi(buyerId);
      const value = await bound.api.claims.responseHours();
      await bound.assertCurrent();
      return value;
    },
  });
  const deadline = active && item?.status === 'open' ? replyDeadline(item.created_at, hours.data) : null;
  const mayEscalate = !!item && active && interventionAvailable(item, hours.data, now);
  useEffect(() => {
    if (deadline === null || deadline <= now) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(100, Math.min(deadline - Date.now() + 50, 60_000)),
    );
    return () => window.clearTimeout(timer);
  }, [deadline, now]);
  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function protect(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: indexKey(buyerId, orderId) }),
      qc.invalidateQueries({ queryKey: ['buyer-conversation', buyerId] }),
      qc.invalidateQueries({ queryKey: ['buyer-claim-policy', buyerId] }),
      view.refetch(),
    ]);
    setNow(Date.now());
  };
  const action = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async (attempt: { seen: BuyerCaseView; intent: BuyerCaseIntent }) =>
      submitBuyerCase(await captureBuyerApi(buyerId), attempt.seen, attempt.intent),
    onSettled: () => {
      sending.current = false;
    },
    onSuccess: async (_, attempt) => {
      if (!dialog.current?.open) return;
      const type = attempt.intent.type;
      if (type === 'open' || type === 'message') {
        setText('');
        setReason('');
        setAgreed(null);
      }
      choose('');
      setCreating(false);
      setConfirmation(null);
      setFlash(
        type === 'open'
          ? 'Recibimos tu reclamo.'
          : type === 'message'
            ? 'Mensaje enviado.'
            : type === 'block'
              ? 'Preferencia de contacto actualizada.'
              : 'MAYAMI recibió tu solicitud de intervención.',
      );
      await refresh();
      window.requestAnimationFrame(() =>
        body.current?.scrollTo({ top: type === 'message' ? body.current.scrollHeight : 0, behavior: 'instant' }),
      );
    },
    onError: () => {
      if (dialog.current?.open) {
        setConfirmation(null);
        setFlash('');
      }
    },
  });
  const busy = action.isPending || checking;
  const offline = view.fetchStatus === 'paused' || messages.fetchStatus === 'paused' || policy.fetchStatus === 'paused';
  const fresh =
    !!record &&
    !busy &&
    view.isSuccess &&
    !view.isFetching &&
    !offline &&
    !action.error &&
    (composing || (active && messages.isSuccess && !messages.isFetching && !!control));
  const rules = policy.data;
  const accepted = !!rules && (rules.accepted || agreed === rules.version);
  const canSend =
    !savedDraft &&
    fresh &&
    validClaimText(text, composing) &&
    (!composing || validClaimReason(reason)) &&
    accepted &&
    policy.isSuccess &&
    !policy.isFetching;
  function apply(intent: BuyerCaseIntent) {
    if (!record || !fresh || sending.current) return;
    sending.current = true;
    oldMessages.current = messages.data?.messages ?? [];
    action.mutate({ seen: record, intent });
  }
  function send() {
    if (!canSend) return;
    if (composing) apply({ type: 'open', reason, text, agreed });
    else if (control) apply({ type: 'message', text, agreed, controls: control });
  }
  function leave() {
    if (sending.current || busy) return;
    if (confirmation) {
      setConfirmation(null);
      return;
    }
    if (dirty) {
      setConfirmation('discard');
      return;
    }
    close();
  }
  async function recover() {
    if (checking || sending.current || !action.variables) return;
    const { seen, intent } = action.variables;
    const original = oldMessages.current;
    setChecking(true);
    try {
      const session = await captureBuyerApi(buyerId);
      const latest = await buyerCaseView(session, buyerId, deliveryId, orderId);
      if (intent.type === 'open' || intent.type === 'message') {
        const entries = latest.current ? (await buyerConversation(session, latest.current, buyerId)).messages : [];
        const result = reconcileBuyerText(seen, latest, intent, original, entries);
        if (result !== 'review') {
          if (result === 'changed' || text.trim() !== intent.text.trim()) setSavedDraft(text);
          setText('');
          setReason('');
          setCreating(false);
          choose('');
          setFlash(
            result === 'found'
              ? 'Tu mensaje ya figura en el historial. No tienes que enviarlo otra vez.'
              : 'El reclamo cambió. Guardamos tu texto aquí para que puedas copiarlo.',
          );
        } else if (action.error?.message === caseUnknown)
          setFlash('No encontramos un mensaje nuevo con ese texto. Comprueba el historial antes de volver a enviar.');
      }
      await refresh();
      action.reset();
      body.current?.scrollTo({ top: 0, behavior: 'instant' });
    } catch {
      setFlash('No pudimos actualizar el historial. Conservamos tu texto.');
    } finally {
      setChecking(false);
    }
  }
  const blocked = !!control?.blocked;
  const allowForm = composing || (active && messages.isSuccess);
  const header =
    confirmation === 'discard'
      ? '¿Salir sin guardar?'
      : confirmation === 'escalate'
        ? 'Pedir intervención'
        : confirmation === 'block'
          ? control?.own_block
            ? 'Retirar mi bloqueo'
            : 'Bloquear contacto'
          : composing
            ? 'Reportar un problema'
            : item
              ? 'Reclamo ' + item.number
              : 'Ayuda con tu entrega';
  const threadReady = messages.isSuccess && !!control;
  const needsAgreement =
    !!rules && !accepted && validClaimText(text, composing) && (!composing || validClaimReason(reason));
  useEffect(() => {
    if (confirmation) exitButton.current?.focus();
  }, [confirmation]);

  return (
    <dialog
      className="case-sheet"
      aria-labelledby={titleId}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
    >
      <div className="case-inner">
        <header>
          <div>
            {record ? (
              <p>
                {record.order.number}
                {record.delivery.stores?.name ? ' · ' + record.delivery.stores.name : ''}
              </p>
            ) : null}
            <h2 id={titleId}>{header}</h2>
          </div>
          <button type="button" aria-label="Cerrar ayuda" className="case-icon" disabled={busy} onClick={leave}>
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className="case-body" key={confirmation ?? (composing ? 'create' : 'thread')} ref={body}>
          {confirmation === 'discard' ? (
            <p>Perderás el texto que aún no enviaste.</p>
          ) : confirmation === 'escalate' ? (
            <p>
              El equipo de MAYAMI revisará esta conversación y lo ocurrido con tu entrega. Recibirás una notificación
              cuando haya novedades.
            </p>
          ) : confirmation === 'block' ? (
            <p>
              {control?.own_block
                ? 'Volverás a recibir mensajes directos de esta tienda si ninguna otra parte mantiene un bloqueo. Los mensajes privados anteriores seguirán siendo privados.'
                : 'Se detendrá el contacto directo con esta tienda en todos tus reclamos. Podrás seguir reportando problemas y enviando información a MAYAMI.'}
            </p>
          ) : (
            <>
              {flash ? (
                <p role="status" className="case-note">
                  {flash}
                </p>
              ) : null}
              {savedDraft ? (
                <section className="case-saved">
                  <label>
                    Tu borrador
                    <textarea readOnly value={savedDraft} />
                  </label>
                  <button type="button" className="text-button" onClick={() => setSavedDraft('')}>
                    Descartar este texto
                  </button>
                </section>
              ) : null}
              {view.isPending && !offline ? <p role="status">Consultando la entrega…</p> : null}
              {view.error ? <QueryError error={view.error} retry={() => view.refetch()} /> : null}
              {view.isSuccess && record && !composing && !item ? (
                <p>No hay un reclamo disponible para esta entrega. Puedes consultar su estado en el pedido.</p>
              ) : null}
              {view.isSuccess && record && composing ? (
                <div className="case-new">
                  <p>
                    La tienda y MAYAMI podrán revisar el problema. Si el contacto está bloqueado, tu mensaje llegará
                    solo a MAYAMI.
                  </p>
                  <fieldset disabled={busy || !!action.error}>
                    <legend>¿Qué pasó con tu entrega?</legend>
                    <div className="case-reasons">
                      {Object.entries(CLAIM_REASON_LABEL).map(([value, label]) => (
                        <label key={value}>
                          <input
                            type="radio"
                            name="case-reason"
                            value={value}
                            checked={reason === value}
                            onChange={() => setReason(value)}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              ) : null}
              {!composing && item && record ? (
                <section className="case-thread" aria-label="Historial del reclamo">
                  {record.cases.length > 1 ? (
                    <label className="case-picker">
                      Conversación
                      <select
                        value={item.id}
                        disabled={busy || dirty}
                        onChange={(e) => {
                          choose(e.target.value);
                          setFlash('');
                          action.reset();
                        }}
                      >
                        {record.cases.map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.number} · {caseIsActive(c.status) ? 'Abierto' : 'Cerrado'}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  <div className="case-state">
                    <div>
                      <strong>{buyerCaseLabel[item.status]}</strong>
                      <p>
                        {CLAIM_REASON_LABEL[item.reason] ?? 'Otro motivo'} · {when(item.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="case-icon"
                      aria-label="Actualizar conversación"
                      disabled={busy || view.isFetching || messages.isFetching || dirty}
                      onClick={() => void refresh()}
                    >
                      <RotateCw size={16} aria-hidden />
                    </button>
                  </div>
                  {messages.isPending && !offline ? <p role="status">Cargando mensajes…</p> : null}
                  {messages.error ? <QueryError error={messages.error} retry={() => messages.refetch()} /> : null}
                  {threadReady && messages.data ? (
                    <ol className="case-messages">
                      {messages.data.messages.map((m) => (
                        <li key={m.id} data-who={m.author_role}>
                          <p>
                            <strong>
                              {m.author_role === 'buyer' ? 'Tú' : m.author_role === 'admin' ? 'MAYAMI' : 'Tienda'}
                            </strong>{' '}
                            · {when(m.created_at)}
                          </p>
                          <p>{m.body}</p>
                          {m.audience === 'buyer_admin' ? <small>Solo tú y MAYAMI</small> : null}
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  {item.resolution ? (
                    <div className="case-note">
                      <strong>Resolución</strong>
                      <p>{item.resolution}</p>
                    </div>
                  ) : null}
                  {active && threadReady ? (
                    <div className="case-next">
                      {blocked ? <p>El contacto directo está bloqueado. Solo MAYAMI recibirá tu mensaje.</p> : null}
                      {item.status === 'open' && !mayEscalate && deadline !== null ? (
                        <p>
                          La tienda tiene hasta el {when(deadline)} para responder. Después podrás pedir que MAYAMI
                          intervenga.
                        </p>
                      ) : null}
                      {item.status === 'open' && hours.isError ? (
                        <p>
                          No pudimos consultar el plazo.{' '}
                          <button type="button" className="text-button" onClick={() => hours.refetch()}>
                            Verificar plazo
                          </button>
                        </p>
                      ) : null}
                      {mayEscalate ? (
                        <button
                          type="button"
                          className="text-button"
                          disabled={!fresh || dirty}
                          onClick={() => setConfirmation('escalate')}
                        >
                          Pedir que MAYAMI intervenga
                        </button>
                      ) : null}
                      {item.status === 'escalated' ? (
                        <p>El equipo de MAYAMI está revisando tu caso. Puedes enviar más información aquí.</p>
                      ) : null}
                      {control?.enabled ? (
                        <details className="case-contact">
                          <summary>
                            Opciones de contacto
                            <ChevronRight size={16} aria-hidden />
                          </summary>
                          <p>Controla los mensajes directos entre esta tienda y tu cuenta.</p>
                          <button
                            type="button"
                            className="text-button"
                            disabled={!fresh || dirty}
                            onClick={() => setConfirmation('block')}
                          >
                            {control.own_block ? 'Retirar mi bloqueo' : 'Bloquear contacto'}
                          </button>
                        </details>
                      ) : null}
                    </div>
                  ) : null}
                  {!active && current && current.id !== item.id ? (
                    <button type="button" className="text-button" onClick={() => choose(current.id)}>
                      Ver reclamo más reciente
                    </button>
                  ) : null}
                  {!active && record.canOpen ? (
                    <button
                      type="button"
                      className="text-button"
                      disabled={busy || dirty}
                      onClick={() => {
                        setCreating(true);
                        setFlash('');
                      }}
                    >
                      Reportar otro problema
                    </button>
                  ) : null}
                </section>
              ) : null}
              {allowForm ? (
                <div className="case-compose">
                  <label>
                    {composing ? 'Describe el problema' : blocked ? 'Mensaje para MAYAMI' : 'Tu mensaje'}
                    <textarea
                      ref={input}
                      value={text}
                      disabled={busy}
                      readOnly={!!action.error}
                      rows={composing ? 4 : 3}
                      maxLength={2000}
                      aria-describedby={titleId + '-help'}
                      placeholder={composing ? 'Cuéntanos qué esperabas recibir y qué ocurrió.' : 'Escribe aquí…'}
                      onChange={(e) => {
                        setText(e.target.value);
                        setFlash('');
                      }}
                    />
                  </label>
                  <small id={titleId + '-help'}>
                    {composing ? 'Mínimo 10 caracteres. ' : ''}Evita incluir datos personales. {text.length}/2000
                  </small>
                  {policy.isPending && !offline ? (
                    <p role="status">Consultando las normas…</p>
                  ) : policy.isError ? (
                    <QueryError error={policy.error} retry={() => policy.refetch()} />
                  ) : rules ? (
                    <div className="case-terms">
                      <details open={!rules.accepted}>
                        <summary>
                          {rules.policy.title}
                          {rules.accepted ? ' · Aceptadas' : ''}
                          <ChevronRight size={16} aria-hidden />
                        </summary>
                        {rules.policy.paragraphs.map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                      </details>
                      {!rules.accepted ? (
                        <label>
                          <input
                            type="checkbox"
                            ref={terms}
                            checked={rules.version === agreed}
                            disabled={busy}
                            onChange={(e) => setAgreed(e.target.checked ? rules.version : null)}
                          />
                          He leído y acepto estas normas para enviar mi mensaje.
                        </label>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </div>
        {offline ? (
          <p role="status" className="case-feedback">
            Sin conexión. Podrás continuar al reconectarte.
          </p>
        ) : null}
        {action.isError && !confirmation ? (
          <div role="alert" className="case-feedback">
            {action.error.message}
            <button className="text-button" type="button" disabled={busy || offline} onClick={() => void recover()}>
              Revisar estado
            </button>
          </div>
        ) : null}
        {confirmation ? (
          <footer>
            <button
              ref={exitButton}
              className="button secondary"
              type="button"
              disabled={busy}
              onClick={() => setConfirmation(null)}
            >
              {confirmation === 'discard' ? 'Seguir aquí' : 'Volver'}
            </button>
            {confirmation === 'discard' ? (
              <button className="button case-danger" type="button" onClick={close}>
                Descartar
              </button>
            ) : (
              <button
                type="button"
                className="button"
                disabled={!fresh || !control || (confirmation === 'escalate' && !mayEscalate)}
                onClick={() => {
                  if (control)
                    apply(
                      confirmation === 'block'
                        ? { type: 'block', blocked: !control.own_block, controls: control }
                        : { type: 'escalate', controls: control },
                    );
                }}
              >
                {busy
                  ? 'Enviando…'
                  : confirmation === 'escalate'
                    ? 'Pedir intervención'
                    : control?.own_block
                      ? 'Retirar bloqueo'
                      : 'Bloquear'}
              </button>
            )}
          </footer>
        ) : allowForm ? (
          <footer>
            {creating && !dirty ? (
              <button type="button" className="button secondary" disabled={busy} onClick={() => setCreating(false)}>
                Volver
              </button>
            ) : null}
            {needsAgreement && !busy && !action.error ? (
              <button
                className="case-agreement"
                type="button"
                onClick={() => {
                  terms.current?.focus();
                  terms.current?.scrollIntoView({ block: 'center' });
                }}
              >
                Revisar y aceptar las normas
              </button>
            ) : null}
            <button type="button" className="button" disabled={!canSend} onClick={send}>
              {checking ? 'Comprobando…' : busy ? 'Enviando…' : composing ? 'Enviar reclamo' : 'Enviar mensaje'}
            </button>
          </footer>
        ) : null}
      </div>
    </dialog>
  );
}
