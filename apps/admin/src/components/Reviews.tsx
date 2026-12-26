'use client';
import { variantDisplayTitle } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { usePanelDecision } from '@/lib/panel-decision';
import { useUnsavedDraft } from './DraftBoundary';
import { nextReviewPage, verifyReview } from '@/lib/review-selection';
import { Pagination } from './Pagination';
import { useState } from 'react';
import type { UgcStaffReview } from '@kora/api';
import { useToast } from './toast';
import { Badge, Button, Card, Dialog, Empty, ErrorBox, Field, Loading, Notice, Select, Tabs, Textarea } from './ui';
import { ago, dateTime } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { run } from '@/lib/kora';
import { useUgc } from '@/lib/ugc';
import { UgcReportsBoard } from './UgcReports';

type Review = UgcStaffReview & {
  is_demo?: boolean;
  products: { title: string; slug: string } | null;
  stores: { name: string } | null;
  order_items: { variant_title: string | null } | null;
};
const PAGE_SIZE = 20;

export function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <span
      role="img"
      aria-label={`${value} de 5 estrellas`}
      className="whitespace-nowrap tracking-[1px]"
      style={{ fontSize: size }}
    >
      <span className="text-[var(--accent,#F2A541)]">{'★'.repeat(Math.max(0, Math.min(5, value)))}</span>
      <span className="text-line-strong">{'★'.repeat(Math.max(0, 5 - Math.max(0, value)))}</span>
    </span>
  );
}

/**
 * Admin moderates (hide with a reason, publish again); a store answers its buyers publicly. Ratings shown in the
 * app are recalculated by the database whenever a review changes state, so neither role edits scores.
 */
export function ReviewsBoard(props: { role: 'admin' | 'seller'; storeId?: string }) {
  const { userId } = useAuth();
  return <ReviewsForActor key={`${userId ?? 'guest'}:${props.role}:${props.storeId ?? 'all'}`} {...props} />;
}

function ReviewsForActor({ role, storeId }: { role: 'admin' | 'seller'; storeId?: string }) {
  const ugc = useUgc();

  const [tab, setTab] = useState<'published' | 'hidden'>('published');
  const [stars, setStars] = useState('');
  const [pending, setPending] = useState(role === 'seller');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<{ review: Review; target: 'review' | 'reply' } | null>(null);
  const q = useQuery({
    queryKey: ['ugc-staff-reviews', ugc.actorId, role, storeId, tab, stars, pending, page, ugc.ownerRevision],
    gcTime: 0,
    enabled: ugc.actorReady !== false && !!ugc.actorId && (role === 'admin' || !!storeId),
    queryFn: () =>
      ugc.read((api) =>
        api.ugc.staffPage({
          storeId: storeId ?? null,
          status: tab,
          maxRating: stars ? Number(stars) : null,
          pending: role === 'seller' && pending && tab === 'published',
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
        }),
      ),
  });
  const rows = (q.data?.items ?? []) as Review[];
  const ids = role === 'admin' ? [...new Set(rows.map((row) => row.user_id))].sort() : [];
  const names = useQuery({
    queryKey: ['ugc-review-authors', ugc.actorId, ids, ugc.ownerRevision],
    gcTime: 0,
    enabled: ugc.actorReady !== false && !!ugc.actorId && ids.length > 0,
    queryFn: () =>
      ugc.read((api) =>
        run<{ id: string; full_name: string | null }[]>(
          api.client.from('profiles').select('id, full_name').in('id', ids),
        ),
      ),
  });
  const name = (id: string) => names.data?.find((row) => row.id === id)?.full_name ?? 'Cliente';
  const summary = useQuery({
    queryKey: ['ugc-reviews-summary', ugc.actorId, storeId, ugc.ownerRevision],
    gcTime: 0,
    queryFn: () =>
      ugc.read((api) =>
        run<{ rating_avg: number | null; rating_count: number }>(
          api.client.from('stores').select('rating_avg, rating_count').eq('id', storeId!).single(),
        ),
      ),
    enabled: ugc.actorReady !== false && !!ugc.actorId && role === 'seller' && !!storeId,
  });
  const completed = () => {
    if (!ugc.isCurrent()) return;
    setPage((p) => nextReviewPage(p, rows.length, role === 'seller' ? pending : open?.target === 'review'));
    setOpen(null);
  };

  // with the "unanswered" filter on, an empty list means everything is answered only if there is something to answer
  const answeredAll = page === 0 && role === 'seller' && pending && tab === 'published' && !!summary.data?.rating_count;

  if (ugc.actorReady === false) return <Loading />;
  return (
    <>
      {role === 'seller' && summary.isError ? (
        <ErrorBox error={summary.error} onRetry={() => summary.refetch()} />
      ) : null}
      {role === 'seller' && summary.data ? (
        <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-[16px] border border-line bg-surface px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-ink-3">Calificación de la tienda</p>
            {summary.data.rating_count && summary.data.rating_avg != null ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-2xl font-bold">
                  {Number(summary.data.rating_avg).toFixed(1).replace('.', ',')}
                </span>
                <Stars value={Math.round(Number(summary.data.rating_avg))} />
              </div>
            ) : (
              <p className="mt-1 text-sm">Aún sin opiniones</p>
            )}
          </div>
          {summary.data.rating_count ? (
            <p className="text-sm text-ink-2">
              {summary.data.rating_count === 1 ? '1 opinión' : summary.data.rating_count + ' opiniones'}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          flush
          value={tab}
          onChange={(value) => {
            setTab(value);
            setPage(0);
          }}
          items={[
            { value: 'published', label: 'Publicadas' },
            { value: 'hidden', label: 'Ocultas' },
          ]}
        />
        <div className="flex min-w-0 grow flex-wrap items-center justify-end gap-x-4 gap-y-1">
          {role === 'seller' && tab === 'published' ? (
            <label className="flex min-h-11 grow cursor-pointer items-center gap-2 text-sm font-semibold text-ink-2 md:grow-0">
              <input
                type="checkbox"
                checked={pending}
                onChange={(e) => {
                  setPending(e.target.checked);
                  setPage(0);
                }}
                className="size-4 accent-[var(--brand)]"
              />
              Solo sin responder
            </label>
          ) : null}
          <div className="min-w-0 basis-[220px] grow md:grow-0">
            <Select
              aria-label="Calificación"
              value={stars}
              onChange={(e) => {
                setStars(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Todas las estrellas</option>
              <option value="1">1 estrella</option>
              <option value="2">Hasta 2 estrellas</option>
              <option value="3">Hasta 3 estrellas</option>
              <option value="4">Hasta 4 estrellas</option>
            </Select>
          </div>
        </div>
      </div>
      {q.isSuccess ? (
        <p role="status" className="mb-3 text-[13px] text-ink-2">
          {q.data.total === 1 ? '1 resultado' : q.data.total + ' resultados'}
          {pending && tab === 'published' ? ' sin responder' : ''}
        </p>
      ) : null}
      <Card padded={false}>
        {q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <ErrorBox error={q.error} onRetry={() => q.refetch()} />
        ) : !rows.length ? (
          <Empty
            title={
              page
                ? 'Sin opiniones en esta página'
                : stars
                  ? 'No hay coincidencias'
                  : tab === 'hidden'
                    ? 'Sin opiniones ocultas'
                    : answeredAll
                      ? 'Respondiste todas las opiniones'
                      : 'Aún no hay opiniones'
            }
            body={
              page
                ? 'Vuelve a la página anterior.'
                : stars
                  ? 'Prueba otra calificación.'
                  : tab === 'hidden'
                    ? 'Aquí verás el motivo si se retira una opinión.'
                    : answeredAll
                      ? 'Puedes volver a leerlas junto con tus respuestas.'
                      : 'Aparecen cuando un comprador califica una entrega completada.'
            }
            action={
              stars ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStars('');
                    setPage(0);
                  }}
                >
                  Quitar filtro
                </Button>
              ) : answeredAll ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setPending(false);
                    setPage(0);
                  }}
                >
                  Ver todas
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-line" data-testid="reviews-list">
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex min-w-0 flex-col gap-3 px-4 py-4 [overflow-wrap:anywhere] sm:gap-5 sm:px-5 lg:flex-row lg:items-start"
                data-testid={`review-row-${r.id}`}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars value={r.rating} />
                    <span className="font-semibold">{r.products?.title || 'Producto de la compra'}</span>
                    {role === 'admin' ? <span className="text-[13px] text-ink-3">{r.stores?.name}</span> : null}
                    {r.is_demo ? <Badge tone="neutral">Demostración</Badge> : null}
                  </div>
                  {r.body ? (
                    <p className="whitespace-pre-line text-[15px] text-ink">{r.body}</p>
                  ) : (
                    <p className="text-[14px] italic text-ink-3">Sin comentario, solo calificación.</p>
                  )}
                  <p className="text-[13px] text-ink-3">
                    {role === 'admin' ? `${name(r.user_id)} · ` : ''}Compra verificada
                    {variantDisplayTitle(r.order_items?.variant_title)
                      ? ` · ${variantDisplayTitle(r.order_items?.variant_title)}`
                      : ''}{' '}
                    · {ago(r.created_at)}
                  </p>
                  {r.reply_body ? (
                    <div className="mt-1 rounded-[12px] bg-sunken p-3">
                      <p className="text-[13px] font-semibold text-ink-2">Respuesta de la tienda · {ago(r.reply_at)}</p>
                      <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{r.reply_body}</p>
                      {r.reply_status === 'hidden' ? (
                        <Notice tone="warning" title="Respuesta oculta">
                          {r.reply_hidden_reason ?? 'Retirada por moderación.'}
                        </Notice>
                      ) : null}
                    </div>
                  ) : null}
                  {r.status === 'hidden' && r.hidden_reason ? (
                    <Notice tone="warning" title="Oculta">
                      {r.hidden_reason}
                    </Notice>
                  ) : null}
                </div>
                <div className="flex min-w-0 shrink-0 flex-wrap gap-2 lg:max-w-[182px] lg:flex-col">
                  {role === 'seller' && r.status === 'published' ? (
                    <Button
                      size="sm"
                      variant={r.reply_body ? 'secondary' : 'primary'}
                      onClick={() => setOpen({ review: r, target: 'reply' })}
                      data-testid={`reply-${r.id}`}
                    >
                      {r.reply_status === 'hidden'
                        ? 'Editar texto oculto'
                        : r.reply_body
                          ? 'Editar respuesta'
                          : 'Responder'}
                    </Button>
                  ) : null}
                  {role === 'admin' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setOpen({ review: r, target: 'review' })}
                      data-testid={`moderate-${r.id}`}
                    >
                      {r.status === 'published' ? 'Ocultar opinión' : 'Restaurar opinión'}
                    </Button>
                  ) : null}
                  {role === 'admin' && r.reply_body ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!ugc.enabled}
                      onClick={() => setOpen({ review: r, target: 'reply' })}
                      data-testid={`moderate-reply-${r.id}`}
                    >
                      {r.reply_status === 'hidden' ? 'Restaurar respuesta' : 'Ocultar respuesta'}
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Pagination
        label="opiniones"
        page={page}
        more={(page + 1) * PAGE_SIZE < (q.data?.total ?? 0)}
        busy={q.isFetching}
        change={setPage}
      />
      {open && role === 'seller' && storeId ? (
        <ReplyDialog
          key={open.review.id}
          review={open.review}
          storeId={storeId}
          onClose={() => setOpen(null)}
          onSaved={completed}
        />
      ) : null}
      {open && role === 'admin' ? (
        <ModerateDialog
          key={open.target + open.review.id}
          review={open.review}
          target={open.target}
          onClose={() => setOpen(null)}
          onSaved={completed}
        />
      ) : null}
      {role === 'admin' ? (
        <div className="mt-8">
          <UgcReportsBoard />
        </div>
      ) : null}
    </>
  );
}

type Actions = { review: Review; onClose: () => void; onSaved: () => void };
const invalidate = [
  'ugc-staff-reviews',
  'ugc-review-authors',
  'ugc-reviews-summary',
  'ugc-reports',
  'ugc-report-context',
  'ugc-state',
];
const changedMessage =
  'La opinión o su respuesta cambió. No se envió la operación. Vuelve a la lista para revisar la versión actual.';

function ReviewPreview({ review: r, reply = false }: { review: Review; reply?: boolean }) {
  const text = reply ? r.reply_body : r.body;
  return (
    <div className="rounded-[14px] bg-sunken p-3 text-sm [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <Stars value={r.rating} />
        <span className="text-xs text-ink-3">{dateTime(reply ? (r.reply_at ?? r.created_at) : r.created_at)}</span>
      </div>
      <p className="mt-1 font-semibold">{r.products?.title || 'Producto de la compra'}</p>
      {variantDisplayTitle(r.order_items?.variant_title) ? (
        <p className="text-xs text-ink-2">{variantDisplayTitle(r.order_items?.variant_title)}</p>
      ) : null}
      <p className="mt-2 whitespace-pre-line">{text || 'Sin comentario.'}</p>
    </div>
  );
}

function ReplyDialog({ review: r, storeId, onClose, onSaved }: Actions & { storeId: string }) {
  const ugc = useUgc();
  const toast = useToast();
  const [body, setBody] = useState(r.reply_body ?? '');
  const [discard, setDiscard] = useState(false);
  const [acceptedVersion, setAcceptedVersion] = useState<string | null>(null);
  const policy = ugc.state.data;
  const accepted = !!policy && 'accepted' in policy && policy.accepted;
  const consent = !!policy && (accepted || acceptedVersion === policy.version);
  const hidden = r.reply_status === 'hidden';
  const edited = body.trim() !== (r.reply_body ?? '').trim();
  useUnsavedDraft(edited);
  const ready =
    ugc.actorReady &&
    !!body.trim() &&
    body.length <= 1000 &&
    edited &&
    consent &&
    ugc.state.isSuccess &&
    !ugc.state.isFetching &&
    r.status === 'published' &&
    r.store_id === storeId;
  const save = usePanelDecision({
    enabled: ready,
    invalidate,
    staleMessage: changedMessage,
    verify: async ({ api }) => {
      const fresh = await api.ugc.status();
      if (fresh.version !== policy?.version || (!fresh.accepted && fresh.version !== acceptedVersion)) return false;
      return verifyReview(api, r, storeId);
    },
    submit: async ({ api, assertCurrent }) => {
      if (!accepted && policy && acceptedVersion === policy.version) {
        await api.ugc.accept(policy.version);
        await assertCurrent();
      }
      return api.reviews.reply(r.id, body.trim());
    },
    complete: () => {
      if (!ugc.isCurrent()) return;
      toast.ok(hidden ? 'Guardada. La respuesta sigue oculta.' : 'Respuesta publicada');
      onSaved();
    },
  });
  const cancel = () => {
    if (save.pending) return;
    if (discard) {
      setDiscard(false);
      return;
    }
    if (edited) {
      setDiscard(true);
      return;
    }
    onClose();
  };
  if (!ugc.actorReady) return null;
  return (
    <Dialog
      open
      busy={save.pending}
      onClose={cancel}
      title={discard ? 'Salir sin guardar' : r.reply_body ? 'Editar respuesta' : 'Responder opinión'}
      footer={
        discard ? (
          <>
            <Button variant="secondary" size="sm" onClick={() => setDiscard(false)}>
              Seguir editando
            </Button>
            <Button size="sm" variant="danger" onClick={onClose}>
              Descartar
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" disabled={save.pending} onClick={cancel}>
              {save.issue ? 'Volver' : 'Cancelar'}
            </Button>
            <Button
              size="sm"
              disabled={!ready || !!save.issue}
              loading={save.pending}
              onClick={save.confirm}
              data-testid="reply-save"
            >
              {hidden ? 'Guardar texto' : 'Publicar respuesta'}
            </Button>
          </>
        )
      }
    >
      {discard ? (
        <Notice tone="warning">Si sales ahora, se perderán los cambios de esta respuesta.</Notice>
      ) : (
        <div className="flex flex-col gap-3 text-sm">
          <ReviewPreview review={r} />
          {hidden ? (
            <Notice tone="warning">La respuesta seguirá oculta por moderación aunque edites el texto.</Notice>
          ) : null}
          <Field
            label={hidden ? 'Texto de la respuesta oculta' : 'Tu respuesta pública'}
            hint={body.length + '/1000 · Evita compartir datos personales.'}
          >
            <Textarea
              value={body}
              disabled={save.pending}
              readOnly={!!save.issue}
              onChange={(event) => setBody(event.target.value)}
              maxLength={1000}
              rows={4}
              data-testid="reply-body"
            />
          </Field>
          {ugc.state.isPending ? (
            <Loading rows={2} />
          ) : ugc.state.isError ? (
            <ErrorBox error={ugc.state.error} onRetry={() => ugc.state.refetch()} />
          ) : policy ? (
            <section aria-label="Normas de opiniones y respuestas">
              <details open={!accepted} className="rounded-[14px] border border-line px-3">
                <summary className="cursor-pointer py-3 font-semibold">
                  {policy.policy.title}
                  {accepted ? ' · Aceptadas' : ''}
                </summary>
                <div className="mb-3 space-y-2">
                  {policy.policy.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </details>
              {!accepted ? (
                <label className="mt-2 flex min-h-11 cursor-pointer items-start gap-2 py-2">
                  <input
                    type="checkbox"
                    checked={acceptedVersion === policy.version}
                    disabled={save.pending}
                    onChange={(event) => setAcceptedVersion(event.target.checked ? policy.version : null)}
                    className="mt-1 size-4 accent-[var(--brand)]"
                    data-testid="reply-accept-policy"
                  />
                  He leído y acepto estas normas para publicar mi respuesta.
                </label>
              ) : null}
            </section>
          ) : null}
          {save.issue ? (
            <div role="alert">
              <Notice tone="warning">{save.issue} Puedes copiar tu texto antes de salir.</Notice>
            </div>
          ) : null}
        </div>
      )}
    </Dialog>
  );
}

const reasons = [
  ['Incluye datos personales', 'Datos personales'],
  ['Lenguaje ofensivo', 'Lenguaje ofensivo'],
  ['No habla del producto ni de la compra', 'Fuera de tema'],
  ['Publicidad o enlaces externos', 'Publicidad o enlaces'],
] as const;
function ModerateDialog({ review: r, target, onClose, onSaved }: Actions & { target: 'review' | 'reply' }) {
  const ugc = useUgc();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const reply = target === 'reply';
  const hide = reply ? r.reply_status !== 'hidden' : r.status === 'published';
  const label = (hide ? 'Ocultar ' : 'Restaurar ') + (reply ? 'respuesta' : 'opinión');
  const valid = ugc.actorReady && (!hide || !!reason) && (!reply || (ugc.enabled && !!r.reply_body));
  const save = usePanelDecision({
    enabled: valid,
    invalidate,
    staleMessage: changedMessage,
    verify: async ({ api }) => {
      if (reply && !(await api.ugc.status()).enabled) return false;
      return verifyReview(api, r, null);
    },
    submit: ({ api }) =>
      reply
        ? api.ugc.moderateReply(r.id, hide, hide ? reason : null)
        : api.reviews.moderate(r.id, hide, hide ? reason : undefined),
    complete: () => {
      if (!ugc.isCurrent()) return;
      toast.ok(
        reply
          ? hide
            ? 'Respuesta oculta. La opinión sigue igual.'
            : 'Respuesta restaurada'
          : hide
            ? 'Opinión oculta'
            : 'Opinión publicada',
      );
      onSaved();
    },
  });
  if (!ugc.actorReady) return null;
  return (
    <Dialog
      open
      busy={save.pending}
      onClose={onClose}
      title={label}
      footer={
        <>
          <Button variant="ghost" size="sm" disabled={save.pending} onClick={onClose}>
            {save.issue ? 'Volver' : 'Cancelar'}
          </Button>
          <Button
            variant={hide ? 'danger' : 'primary'}
            size="sm"
            disabled={!valid || !!save.issue}
            onClick={save.confirm}
            loading={save.pending}
            data-testid="moderate-save"
          >
            {hide ? 'Ocultar' : 'Restaurar'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <ReviewPreview review={r} reply={reply} />
        {hide ? (
          <Field
            label={reply ? 'Motivo para la tienda' : 'Motivo para el cliente'}
            hint={reason ? 'Se mostrará «' + reason + '».' : undefined}
          >
            <Select
              value={reason}
              disabled={save.pending || !!save.issue}
              onChange={(event) => setReason(event.target.value)}
              data-testid="moderate-reason"
            >
              <option value="">Elige un motivo</option>
              {reasons.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Notice tone={hide ? 'warning' : 'info'}>
          {reply
            ? hide
              ? 'Solo se oculta la respuesta. La opinión y su calificación se conservan.'
              : r.status === 'hidden'
                ? 'Se restaura la respuesta, pero la opinión continúa oculta.'
                : 'La respuesta volverá a aparecer bajo la opinión.'
            : hide
              ? 'La opinión dejará de contar en la calificación. Una crítica honesta puede ser negativa.'
              : 'La opinión volverá a mostrarse y contará en la calificación.'}
        </Notice>
        {reply && !ugc.enabled && !save.pending ? (
          <Notice tone="warning">No se pudo comprobar si puedes moderar esta respuesta.</Notice>
        ) : null}
        {save.issue ? (
          <div role="alert">
            <Notice tone="warning">{save.issue}</Notice>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
