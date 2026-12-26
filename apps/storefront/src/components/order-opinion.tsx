'use client';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  canEditReview,
  changedRating,
  changedReview,
  currentRating,
  editDeadline,
  ratingAllowed,
  ratingPresent,
  ratingPurchases,
  writeRating,
  matchesReview,
  type PurchaseRating,
  type OrderItem,
  type ReviewWrite,
} from '@kora/api';
import { Star, ChevronRight } from 'lucide-react';
import { captureBuyerApi } from '@/lib/actor-api';
import { PublicationRules, usePublicationRules } from './participation-rules';
import './product-reviews.css';

const words = ['Muy malo', 'Malo', 'Aceptable', 'Bueno', 'Excelente'];
const orderKey = (buyer: string, order: string) => ['purchase-ratings', buyer, order] as const;
function deadline(review: PurchaseRating) {
  const end = editDeadline(review);
  return end !== null
    ? new Date(end).toLocaleString('es-VE', {
        timeZone: 'America/Caracas',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';
}
export function OrderOpinion({ buyerId, item }: { buyerId: string; item: OrderItem }) {
  const qc = useQueryClient();
  const rows = useQuery({
    queryKey: orderKey(buyerId, item.order_id),
    staleTime: 30_000,
    retry: false,
    gcTime: 0,
    queryFn: async () => ratingPurchases(await captureBuyerApi(buyerId), buyerId, { orderId: item.order_id }),
  });
  const [editing, setEditing] = useState(false);
  const [notice, notify] = useState('');
  const available = rows.data?.items.some(
    (i) => i.id === item.id && i.product_id === item.product_id && i.fulfillment_id === item.fulfillment_id,
  );
  const review = rows.data?.reviews.find((r) => r.order_item_id === item.id);
  const fresh = !!available && rows.isSuccess && !rows.isFetching && rows.fetchStatus !== 'paused';
  const allowed = !review || canEditReview(review);
  if (!editing && rows.isPending) return <div aria-hidden className="opinion-space" />;
  if (!editing && !available && !rows.isError) return null;
  return (
    <div className="order-opinion">
      {notice ? (
        <p role="status" className="notice">
          {notice}
        </p>
      ) : null}
      {rows.isError ? (
        <div role="alert">
          No pudimos consultar tu opinión.{' '}
          <button type="button" className="text-button" onClick={() => rows.refetch()}>
            Actualizar
          </button>
        </div>
      ) : null}
      {editing ? (
        <div className="review-editor">
          <ReviewForm
            item={item}
            buyerId={buyerId}
            existing={review}
            fresh={fresh}
            onCancel={() => setEditing(false)}
            onSaved={async (status) => {
              setEditing(false);
              notify(
                status === 'hidden'
                  ? 'Cambios guardados. Tu opinión sigue oculta por moderación.'
                  : 'Gracias por calificar tu compra.',
              );
              await Promise.all([
                qc.invalidateQueries({ queryKey: orderKey(buyerId, item.order_id) }),
                qc.invalidateQueries({ queryKey: ['product-reviews', item.product_id] }),
                qc.invalidateQueries({ queryKey: ['reviewable-purchases', buyerId, item.product_id] }),
              ]);
            }}
          />
        </div>
      ) : available ? (
        <div className="opinion-entry">
          {review ? (
            <span>
              <Star size={15} fill="currentColor" aria-hidden />
              {review.rating}/5 · {review.status === 'hidden' ? 'Oculta por moderación' : 'Tu opinión'}
            </span>
          ) : null}
          {allowed ? (
            <button
              type="button"
              className="text-button"
              disabled={!fresh}
              aria-label={(review ? 'Editar opinión de ' : 'Calificar ') + item.title}
              onClick={() => {
                notify('');
                setEditing(true);
              }}
            >
              {!review ? <Star size={16} aria-hidden /> : null}
              {review ? 'Editar opinión' : 'Calificar mi compra'} <ChevronRight size={15} aria-hidden />
            </button>
          ) : (
            <small>Terminó el plazo de edición de 60 días.</small>
          )}
        </div>
      ) : null}
    </div>
  );
}
export function ReviewForm({
  buyerId,
  item,
  existing,
  fresh,
  onBusy,
  onDirty,
  onCancel,
  onSaved,
}: {
  buyerId: string;
  item: OrderItem;
  existing?: PurchaseRating;
  fresh: boolean;
  onBusy?: (busy: boolean) => void;
  onDirty?: (dirty: boolean) => void;
  onCancel: () => void;
  onSaved: (status: PurchaseRating['status']) => Promise<void>;
}) {
  const rules = usePublicationRules(buyerId);
  const uid = useId();
  const [previous, setPrevious] = useState(existing);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [body, setBody] = useState(existing?.body ?? '');
  const [discard, setDiscard] = useState(false);
  const [checking, check] = useState(false);
  const [problem, showProblem] = useState('');
  const [updated, update] = useState<{ review?: PurchaseRating } | null>(null);
  const pending = useRef(false);
  const mounted = useRef(true);
  const title = useRef<HTMLHeadingElement>(null);
  const dirty = (!!previous || !!body.trim() || !!rating) && changedRating(previous, rating, body);
  const expired = !!previous && !canEditReview(previous);
  const [preview, hover] = useState(0);
  useEffect(() => {
    mounted.current = true;
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: 'nearest' });
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    onDirty?.(dirty);
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, onDirty]);
  const submit = useMutation({
    networkMode: 'always',
    retry: false,
    mutationFn: async (snapshot: ReviewWrite) => {
      const bound = await captureBuyerApi(buyerId);
      return writeRating(
        {
          ...bound,
          assertCurrent: async () => {
            if (!mounted.current) throw new Error('Vuelve a abrir tu opinión.');
            await bound.assertCurrent();
          },
        },
        snapshot,
      );
    },
    onSuccess: async (result) => {
      if (mounted.current) {
        onDirty?.(false);
        await onSaved(result.status);
      }
    },
    onSettled: () => {
      pending.current = false;
      if (mounted.current) onBusy?.(false);
    },
  });
  const busy = submit.isPending || checking;
  const locked = busy || !!submit.error || !!updated;
  const eligible = fresh && dirty && !expired && ratingAllowed(rating, body) && rules.ready && !locked && !discard;
  async function reconcile() {
    if (!submit.variables || busy || pending.current) return;
    check(true);
    showProblem('');
    onBusy?.(true);
    try {
      const bound = await captureBuyerApi(buyerId);
      const latest = await currentRating(bound, buyerId, item);
      if (!mounted.current) return;
      if (ratingPresent(latest, submit.variables) && latest) {
        onDirty?.(false);
        await onSaved(latest.status);
        return;
      }
      if (!matchesReview(previous, latest)) update({ review: latest });
      else showProblem('Tu texto sigue aquí. Revisa la calificación y vuelve a guardar cuando quieras.');
      if (!rules.q.data?.accepted) await rules.q.refetch();
      submit.reset();
    } catch {
      showProblem('No pudimos comprobar la opinión. Conservamos tu comentario para que puedas copiarlo.');
    } finally {
      if (mounted.current) {
        check(false);
        onBusy?.(false);
      }
    }
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!eligible || pending.current) return;
    pending.current = true;
    onBusy?.(true);
    showProblem('');
    submit.mutate({ buyer: buyerId, item, previous, rating, body, agreed: rules.agreed });
  }
  function close() {
    onDirty?.(false);
    onCancel();
  }
  return (
    <form
      onSubmit={save}
      className="review-form"
      aria-label={previous ? 'Editar mi opinión' : 'Calificar mi compra'}
      data-testid="product-review-form"
    >
      <h3 ref={title} tabIndex={-1}>
        {previous ? 'Edita tu opinión' : '¿Qué tal tu compra?'}
      </h3>
      {previous?.status === 'hidden' ? (
        <p className="notice">
          Tu opinión está oculta por moderación. Editarla no la publica de nuevo automáticamente.
        </p>
      ) : null}
      {previous ? (
        <p className="review-deadline">
          {expired
            ? 'Terminó el plazo de edición.'
            : 'Puedes editarla hasta el ' + deadline(previous) + ' (hora de Venezuela).'}
        </p>
      ) : null}
      <fieldset disabled={busy}>
        <legend>Tu calificación</legend>
        <div className="review-rating-input" onMouseLeave={() => hover(0)}>
          {words.map((word, i) => (
            <label
              key={word}
              onMouseEnter={() => {
                if (!locked) hover(i + 1);
              }}
            >
              <input
                className="sr-only"
                type="radio"
                name={'rating-' + uid}
                value={i + 1}
                disabled={locked || expired}
                checked={rating === i + 1}
                onChange={() => {
                  setRating(i + 1);
                  hover(0);
                  showProblem('');
                }}
                aria-label={i + 1 + (i === 0 ? ' estrella, ' : ' estrellas, ') + word}
              />
              <Star size={25} aria-hidden="true" fill={i < (preview || rating) ? 'currentColor' : 'none'} />
              <span className="sr-only">{word}</span>
            </label>
          ))}
        </div>
        <p className="review-rating-word" aria-live="polite">
          {preview || rating ? words[(preview || rating) - 1] : 'Elige de 1 a 5 estrellas'}
        </p>
        <label className="review-body-label" htmlFor={uid + '-body'}>
          Tu comentario <span>(opcional)</span>
        </label>
        <textarea
          id={uid + '-body'}
          value={body}
          maxLength={1000}
          rows={3}
          readOnly={locked || expired}
          onChange={(event) => {
            setBody(event.target.value);
            showProblem('');
          }}
          aria-describedby={uid + '-help'}
          placeholder="Calidad, tamaño, cómo llegó…"
        />
        <p className="review-form-help" id={uid + '-help'}>
          {body.length}/1000 · Se publica con tu nombre y la inicial de tu apellido. Evita compartir datos personales.
        </p>
      </fieldset>
      <PublicationRules rules={rules} locked={locked} />
      {submit.error ? (
        <div role="alert" className="opinion-warning">
          <p>{submit.error.message}</p>
          <button type="button" className="text-button" onClick={() => void reconcile()} disabled={busy}>
            {checking ? 'Comprobando…' : 'Revisar opinión'}
          </button>
        </div>
      ) : null}
      {updated ? (
        <div className="opinion-warning" role="alert">
          <p>{changedReview}</p>
          <p>
            {updated.review
              ? 'Opinión guardada · ' + updated.review.rating + '/5'
              : 'Actualmente no hay una opinión guardada.'}
          </p>
          {updated.review?.body ? <p>{updated.review.body}</p> : null}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setPrevious(updated.review);
              setRating(updated.review?.rating ?? 0);
              setBody(updated.review?.body ?? '');
              update(null);
            }}
          >
            Reemplazar mi borrador por la versión guardada
          </button>
        </div>
      ) : null}
      {problem ? (
        <p role="status" className="notice">
          {problem}
        </p>
      ) : null}
      {discard ? (
        <div className="opinion-warning" role="alert">
          <strong>¿Descartar los cambios?</strong>
          <div className="review-form-actions">
            <button type="button" className="button secondary" onClick={close}>
              Descartar
            </button>
            <button type="button" className="button" onClick={() => setDiscard(false)}>
              Seguir editando
            </button>
          </div>
        </div>
      ) : (
        <div className="review-form-actions">
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => (dirty ? setDiscard(true) : close())}
          >
            Cancelar
          </button>
          <button type="submit" className="button" disabled={!eligible} aria-busy={submit.isPending}>
            {submit.isPending ? 'Guardando…' : previous ? 'Guardar cambios' : 'Publicar opinión'}
          </button>
        </div>
      )}
    </form>
  );
}
