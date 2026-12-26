'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { CLAIM_REASON_LABEL, CLAIM_STATUS_LABEL } from '@kora/core';
import type { Api, Claim, ClaimAudience, ClaimUgcStatus } from '@kora/api';
import { MessageSquareText, RefreshCw } from 'lucide-react';
import {
  activeClaims,
  recipientOptions,
  sameClaim,
  sameConversation,
  sameDeliveryControls,
  type ThreadEntry,
} from '@/lib/claim-inbox';
import { run } from '@/lib/kora';
import { ago, claimTone, dateTime } from '@/lib/format';
import { brand } from '@/lib/brand';
import { ClaimSafetyActions, ClaimModeration, CLAIM_AUDIENCES, useClaimSafety } from './ClaimSafety';
import { useToast } from './toast';
import { Badge, Button, Dialog, ErrorBox, Field, LinkButton, Loading, Notice, Select, Textarea } from './ui';
import type { ClaimRow } from './Claims';
import { useUnsavedDraft } from './DraftBoundary';

type View = { record: Claim; messages: ThreadEntry[] };
type Mode = 'read' | 'reply' | 'close';
type Action = {
  view: View;
  controls: ClaimUgcStatus;
  text: string;
} & (
  | { type: 'close'; decision: 'resolved' | 'rejected' }
  | { type: 'reply'; audience: '' | ClaimAudience; policyVersion: string | null }
);
type Attempt = 'closed' | 'sent' | 'changed' | 'rules' | 'unknown';

async function readThread(api: Api, check: () => Promise<void>, entry: ClaimRow): Promise<View> {
  const record = await run<Claim | null>(
    api.client.from('claims').select('*').eq('id', entry.id).eq('store_id', entry.store_id).maybeSingle(),
  );
  if (
    !record ||
    record.buyer_id !== entry.buyer_id ||
    record.order_id !== entry.order_id ||
    record.fulfillment_id !== entry.fulfillment_id
  )
    throw new Error('Este reclamo ya no está disponible.');
  const messages: ThreadEntry[] = [];
  let total = 0;
  do {
    await check();
    const { data, error, count } = await api.client
      .from('claim_messages')
      .select('*', { count: 'exact' })
      .eq('claim_id', entry.id)
      .order('created_at')
      .order('id')
      .range(messages.length, messages.length + 99);
    if (error || count === null || !data || (messages.length > 0 && (total !== count || !data.length)))
      throw new Error('No se pudo leer la conversación completa. Actualízala para continuar.');
    total = count;
    messages.push(...(data as unknown as ThreadEntry[]));
    if (messages.length > total || (!data.length && total > 0))
      throw new Error('La conversación cambió. Vuelve a consultarla.');
  } while (messages.length < total);
  if (new Set(messages.map((m) => m.id)).size !== messages.length)
    throw new Error('La conversación cambió. Vuelve a consultarla.');
  return { record, messages };
}

export function ClaimDialog({
  claim,
  role,
  onClose,
}: {
  claim: ClaimRow;
  role: 'seller' | 'admin';
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const safety = useClaimSafety(claim.id);
  const gate = useRef(false);
  const [mode, setMode] = useState<Mode>('read');
  const [discard, setDiscard] = useState(false);
  const [body, setBody] = useState('');
  const [resolution, setResolution] = useState('');
  const [decision, setDecision] = useState<'' | 'resolved' | 'rejected'>('');
  const [audience, setAudience] = useState<'' | ClaimAudience>('');
  const [agreed, setAgreed] = useState<string | null>(null);
  const [issue, setIssue] = useState('');
  const [inspected, setInspected] = useState<{ view: View; controls: ClaimUgcStatus } | null>(null);
  const draft = !!(body.trim() || resolution.trim());
  useUnsavedDraft(draft);
  const thread = useQuery({
    queryKey: ['claim-messages', safety.actorId, claim.id, safety.ownerRevision, role],
    queryFn: () => safety.read((api, check) => readThread(api, check, claim)),
    enabled: safety.actorReady && !!safety.actorId && safety.status.isSuccess && safety.status.data.actor_role === role,
    refetchInterval: mode === 'read' && activeClaims.includes(claim.status) ? 20000 : false,
    gcTime: 0,
    retry: false,
  });
  const view = safety.status.isSuccess && safety.status.data.actor_role === role ? thread.data : undefined;
  // A claim stores its opening description twice. Prefer the moderated conversation,
  // whose entries retain their audience even after a contact block is lifted.
  const entries =
    view?.messages.filter(
      (m) => role === 'admin' || m.audience == null || m.audience === 'participants' || m.audience === 'store_admin',
    ) ?? [];
  const record = view?.record;
  const status = safety.status.data;
  const admin = status?.actor_role === 'admin' && role === 'admin';
  const open = record && activeClaims.includes(record.status);
  const validRole = !!status && role === status.actor_role;
  const available = !!view && open && validRole && safety.statusReady && thread.isSuccess && !thread.isFetching;
  const policy = safety.state.data;
  const accepted = !!policy && 'accepted' in policy && policy.accepted;
  const consent =
    !!policy && safety.state.isSuccess && !safety.state.isFetching && (accepted || policy.version === agreed);
  const options = recipientOptions(status);
  const allowed = admin ? !!audience && options.includes(audience) : status?.actor_role === 'seller';
  const canSend = !!body.trim() && consent && allowed;
  const changed =
    !!inspected &&
    !!view &&
    !!status &&
    (!sameClaim(inspected.view.record, view.record) ||
      !sameConversation(inspected.view.messages, view.messages) ||
      !sameDeliveryControls(inspected.controls, status));
  const refresh = () => {
    for (const key of [
      'claim-messages',
      'claims',
      'claim-evidence',
      'claim-safety',
      'ugc-state',
      'admin-dashboard',
      'seller-dashboard',
    ]) {
      void qc.invalidateQueries({ queryKey: [key] });
    }
  };
  const action = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: (attempt: Action) =>
      safety.run(async (api, check): Promise<Attempt> => {
        const current = await api.claimUgc.status(claim.id);
        if (!sameDeliveryControls(attempt.controls, current) || current.actor_role !== role) return 'changed';
        if (attempt.type === 'reply') {
          if (
            current.actor_role === 'admin' &&
            (!attempt.audience || !recipientOptions(current).includes(attempt.audience))
          )
            return 'changed';
          const rules = await api.ugc.status();
          if (!rules.accepted) {
            if (rules.version !== attempt.policyVersion) return 'rules';
            await check();
            await api.ugc.accept(rules.version);
          }
        }
        const fresh = await readThread(api, check, claim);
        if (
          !sameClaim(attempt.view.record, fresh.record) ||
          !activeClaims.includes(fresh.record.status) ||
          !sameConversation(attempt.view.messages, fresh.messages)
        )
          return 'changed';
        await check();
        try {
          if (attempt.type === 'close') {
            if (current.actor_role !== 'admin') return 'changed';
            await api.admin.resolveClaim(claim.id, attempt.decision, attempt.text);
            return 'closed';
          }
          if (current.actor_role === 'admin' && current.enabled) {
            if (!attempt.audience) return 'changed';
            await api.claimUgc.adminMessage(claim.id, attempt.text, attempt.audience);
          } else {
            if (current.actor_role === 'admin' && attempt.audience !== 'participants') return 'changed';
            await api.claims.post(claim.id, attempt.text);
          }
          return 'sent';
        } catch {
          return 'unknown';
        }
      }),
    onSuccess: (outcome) => {
      if (!safety.isCurrent()) return;
      refresh();
      if (outcome === 'closed') {
        toast.ok('Reclamo cerrado');
        onClose();
        return;
      }
      if (outcome === 'sent') {
        setBody('');
        setAudience('');
        setMode('read');
        setInspected(null);
        toast.ok('Mensaje enviado');
        return;
      }
      setIssue(
        outcome === 'unknown'
          ? 'No se pudo confirmar el resultado. Revisa el historial actualizado antes de repetir la operación.'
          : outcome === 'rules'
            ? 'Las normas cambiaron. Revísalas antes de enviar.'
            : 'El reclamo o la conversación cambiaron. No se envió la operación. Revisa la nueva información.',
      );
    },
    onError: () => {
      if (safety.isCurrent()) {
        setIssue('No pudimos comprobar el estado del reclamo. No se envió la operación.');
        refresh();
      }
    },
    onSettled: () => {
      gate.current = false;
    },
  });
  const pending = action.isPending;
  const lock = !!issue || changed || !available || pending;
  function apply() {
    if (!inspected || gate.current || lock || mode === 'read') return;
    if (mode === 'close' && admin && decision && resolution.trim()) {
      gate.current = true;
      action.mutate({ ...inspected, type: 'close', decision, text: resolution.trim() });
    } else if (mode === 'reply' && canSend) {
      gate.current = true;
      action.mutate({ ...inspected, type: 'reply', audience, text: body.trim(), policyVersion: agreed });
    }
  }
  function leave() {
    if (gate.current || pending) return;
    if (discard) {
      setDiscard(false);
      return;
    }
    if (draft) {
      setDiscard(true);
      return;
    }
    onClose();
  }
  function goBack() {
    setIssue('');
    setMode('read');
    setInspected(null);
    setAudience('');
    setDecision('');
  }
  function begin(next: 'reply' | 'close') {
    if (!available || !view || !status || gate.current) return;
    setInspected({ view, controls: status });
    setMode(next);
  }
  if (!safety.actorReady) return null;
  const canReply = available && (!admin || !!options.length);
  const footer = discard ? (
    <>
      <Button size="sm" variant="secondary" onClick={() => setDiscard(false)}>
        Seguir aquí
      </Button>
      <Button size="sm" variant="danger" onClick={onClose}>
        Descartar borrador
      </Button>
    </>
  ) : mode === 'read' ? (
    open && validRole ? (
      <>
        {admin ? (
          <Button size="sm" variant="secondary" disabled={!available || !!body.trim()} onClick={() => begin('close')}>
            {resolution ? 'Retomar cierre' : 'Cerrar caso'}
          </Button>
        ) : null}
        <Button
          size="sm"
          icon={MessageSquareText}
          disabled={!canReply || !!resolution.trim()}
          onClick={() => begin('reply')}
        >
          {body ? 'Retomar respuesta' : 'Responder'}
        </Button>
      </>
    ) : undefined
  ) : (
    <>
      <Button size="sm" variant="ghost" disabled={pending} onClick={goBack}>
        {issue || changed ? 'Revisar conversación' : 'Volver'}
      </Button>
      {!issue && !changed ? (
        <Button
          size="sm"
          variant={mode === 'close' && decision === 'rejected' ? 'danger' : 'primary'}
          loading={pending}
          disabled={lock || (mode === 'reply' ? !canSend : !decision || !resolution.trim() || !admin)}
          onClick={apply}
        >
          {mode === 'reply'
            ? 'Enviar mensaje'
            : decision === 'rejected'
              ? 'Cerrar sin lugar'
              : decision === 'resolved'
                ? 'Cerrar como resuelto'
                : 'Confirmar cierre'}
        </Button>
      ) : null}
    </>
  );
  return (
    <Dialog
      open
      wide
      busy={pending}
      title={
        (discard ? 'Salir del caso' : mode === 'read' ? 'Reclamo' : mode === 'close' ? 'Cerrar' : 'Responder') +
        ' ' +
        claim.number
      }
      onClose={leave}
      footer={footer}
    >
      <div key={discard ? 'discard' : mode} className="flex min-w-0 flex-col gap-4 text-sm [overflow-wrap:anywhere]">
        {discard ? (
          <Notice tone="warning" title="Hay un borrador sin enviar">
            Si sales ahora, se perderá lo que escribiste.
          </Notice>
        ) : (
          <>
            {safety.status.isPending || (validRole && thread.isPending) ? <Loading /> : null}
            {status && !validRole ? (
              <Notice tone="warning">
                El rol de tu cuenta en este caso es diferente al de esta vista. Abre el reclamo desde{' '}
                {status.actor_role === 'buyer'
                  ? 'tus compras'
                  : status.actor_role === 'admin'
                    ? 'administración'
                    : 'la tienda'}{' '}
                para participar.
              </Notice>
            ) : null}
            {thread.isError ? <ErrorBox error={thread.error} onRetry={() => thread.refetch()} /> : null}
            {safety.status.isError ? (
              <ErrorBox error={safety.status.error} onRetry={() => safety.status.refetch()} />
            ) : null}
            {view && record ? (
              <>
                <div className="flex items-center justify-between gap-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <Badge tone={claimTone[record.status]}>
                      {record.status === 'rejected' ? 'Cerrado sin lugar' : CLAIM_STATUS_LABEL[record.status]}
                    </Badge>
                    <span className="text-[13px] font-semibold">
                      {CLAIM_REASON_LABEL[record.reason] ?? 'Otro motivo'}
                    </span>
                  </div>
                  {mode === 'read' ? (
                    <button
                      type="button"
                      title="Actualizar conversación"
                      aria-label="Actualizar conversación"
                      className="ml-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-sunken focus-visible:outline-brand"
                      onClick={refresh}
                      disabled={thread.isFetching || pending}
                    >
                      <RefreshCw
                        aria-hidden
                        size={16}
                        className={thread.isFetching ? 'animate-spin motion-reduce:animate-none' : ''}
                      />
                    </button>
                  ) : null}
                </div>
                {mode === 'read' ? (
                  <>
                    {!status?.enabled && !status?.blocked && !view.messages.length ? (
                      <section className="rounded-[16px] bg-sunken p-3 sm:p-4" aria-label="Motivo del reclamo">
                        <p className="mb-1 text-xs font-semibold text-ink-2">Cliente · {dateTime(record.created_at)}</p>
                        <p className="whitespace-pre-line leading-relaxed">{record.description}</p>
                      </section>
                    ) : null}
                    {record.resolution ? (
                      <Notice tone={record.status === 'resolved' ? 'success' : 'info'} title="Resolución">
                        {record.resolution}
                      </Notice>
                    ) : null}

                    {status?.blocked ? (
                      <Notice tone="warning">
                        Contacto directo bloqueado.{' '}
                        {admin ? 'Elige una sola parte al responder.' : 'Solo MAYAMI recibirá tu mensaje.'}
                      </Notice>
                    ) : null}
                    {entries.length ? (
                      <ol aria-label="Conversación" className="flex flex-col gap-3">
                        {entries.map((m) => (
                          <li
                            key={m.id}
                            className={`max-w-[94%] rounded-[14px] px-3 py-2.5 text-sm sm:max-w-[82%] ${m.author_role === role ? 'self-end bg-brand-soft' : 'self-start bg-sunken'}`}
                          >
                            <p className="mb-1 text-[12px] font-semibold text-ink-2">
                              {m.author_role === 'buyer'
                                ? 'Cliente'
                                : m.author_role === 'seller'
                                  ? 'Tienda'
                                  : brand.name}{' '}
                              · {m === entries[0] ? dateTime(m.created_at) : ago(m.created_at)}
                            </p>
                            <p className="whitespace-pre-line leading-relaxed">
                              {m.hidden ? 'Mensaje retirado por moderación' : m.body}
                            </p>
                            <p className="mt-1 text-xs text-ink-2">{CLAIM_AUDIENCES[m.audience ?? 'participants']}</p>
                            {validRole && status?.enabled && !safety.status.isError ? (
                              admin ? (
                                <ClaimModeration
                                  claimId={claim.id}
                                  messageId={m.id}
                                  hidden={m.hidden === true}
                                  onDone={refresh}
                                />
                              ) : m.author_role !== 'seller' && !m.hidden ? (
                                <ClaimSafetyActions claimId={claim.id} messageId={m.id} />
                              ) : null
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-center text-sm text-ink-3">Aún no hay respuestas.</p>
                    )}
                    {role === 'seller' && validRole && status?.enabled && !safety.status.isError ? (
                      <ClaimSafetyActions claimId={claim.id} counterpart />
                    ) : null}
                    {draft ? (
                      <Notice>
                        <p>Tu borrador sigue aquí.</p>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setBody('');
                            setResolution('');
                          }}
                        >
                          Descartar borrador
                        </Button>
                      </Notice>
                    ) : null}
                    {role === 'admin' && claim.orders?.number ? (
                      <LinkButton
                        variant="secondary"
                        size="sm"
                        href={'/admin/pedidos/ver?id=' + encodeURIComponent(claim.order_id)}
                      >
                        Ver pedido {claim.orders.number}
                      </LinkButton>
                    ) : null}
                    {admin && status?.blocked && !options.length ? (
                      <Notice tone="warning">
                        En este caso solo se permiten mensajes privados. El envío no está disponible.
                      </Notice>
                    ) : null}
                  </>
                ) : null}
                {mode === 'reply' ? (
                  <>
                    {admin ? (
                      <Field label="Quién recibe el mensaje">
                        <Select
                          autoFocus
                          value={allowed ? audience : ''}
                          disabled={pending || !!issue || changed}
                          onChange={(e) => setAudience(e.target.value as typeof audience)}
                        >
                          <option value="">Elige a quién escribir</option>
                          {options.map((key) => (
                            <option key={key} value={key}>
                              {key === 'participants'
                                ? 'Cliente y tienda'
                                : key === 'buyer_admin'
                                  ? 'Cliente y MAYAMI'
                                  : 'Tienda y MAYAMI'}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    ) : (
                      <p className="font-medium">
                        {status?.blocked
                          ? 'Solo MAYAMI recibirá tu mensaje.'
                          : 'El cliente y MAYAMI podrán leer tu respuesta.'}
                      </p>
                    )}
                    {admin && status?.blocked ? (
                      <p className="text-ink-2">
                        El contacto directo está bloqueado. Puedes escribir por separado a cada parte.
                      </p>
                    ) : null}
                    <Field label="Mensaje" hint={body.length + '/2000'}>
                      <Textarea
                        autoFocus={!admin}
                        value={body}
                        maxLength={2000}
                        disabled={pending}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Explica el próximo paso."
                      />
                    </Field>
                    {safety.state.isPending ? (
                      <Loading rows={2} />
                    ) : safety.state.isError ? (
                      <ErrorBox error={safety.state.error} onRetry={() => safety.state.refetch()} />
                    ) : policy ? (
                      <section aria-label="Normas para mensajes">
                        <details open={!accepted} className="rounded-[14px] border border-line px-3 text-sm">
                          <summary className="cursor-pointer py-3 font-semibold">
                            {policy.policy.title}
                            {accepted ? ' · Aceptadas' : ''}
                          </summary>
                          <div className="mb-3 space-y-2">
                            {policy.policy.paragraphs.map((paragraph, i) => (
                              <p key={i}>{paragraph}</p>
                            ))}
                          </div>
                        </details>
                        {!accepted ? (
                          <label className="mt-2 flex min-h-11 cursor-pointer items-start gap-2 py-2">
                            <input
                              type="checkbox"
                              className="mt-1"
                              checked={agreed === policy.version}
                              disabled={pending}
                              onChange={(e) => setAgreed(e.target.checked ? policy.version : null)}
                            />
                            He leído y acepto estas normas para enviar mensajes.
                          </label>
                        ) : null}
                      </section>
                    ) : null}
                  </>
                ) : null}
                {mode === 'close' ? (
                  <>
                    <Field label="Resultado del reclamo">
                      <Select
                        autoFocus
                        disabled={pending}
                        value={decision}
                        onChange={(e) => setDecision(e.target.value as typeof decision)}
                      >
                        <option value="">Elige el resultado</option>
                        <option value="resolved">Resuelto</option>
                        <option value="rejected">Sin lugar</option>
                      </Select>
                    </Field>
                    <Field label="Resolución" hint="El cliente y la tienda verán este texto.">
                      <Textarea
                        value={resolution}
                        disabled={pending}
                        maxLength={2000}
                        onChange={(e) => setResolution(e.target.value)}
                        placeholder="Explica la decisión y los pasos acordados."
                      />
                    </Field>
                    <Notice tone="warning" title="La conversación quedará cerrada">
                      Esta acción no devuelve dinero. Si corresponde un reembolso, regístralo en el pedido.
                    </Notice>
                  </>
                ) : null}
              </>
            ) : null}
            {issue || changed ? (
              <div role="alert">
                <Notice tone="warning">
                  {issue || 'Hay cambios en este caso. Revisa la conversación antes de continuar.'}
                </Notice>
              </div>
            ) : null}
          </>
        )}
      </div>
    </Dialog>
  );
}
