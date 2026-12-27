import type { PublicReview } from './types';
import type { UgcBlock, UgcTarget, UgcReason, UgcStatus } from './ugc';
import { runUgcActor, UgcActorChangedError } from './ugc-state';

export const reviewReasons = [
  ['harassment', 'Acoso o amenazas'],
  ['hate', 'Odio o discriminación'],
  ['sexual', 'Contenido sexual'],
  ['child_safety', 'Riesgo para menores'],
  ['personal_data', 'Datos personales'],
  ['fraud', 'Fraude o engaño'],
  ['spam', 'Spam o publicidad'],
  ['other', 'Otro motivo'],
] as const satisfies ReadonlyArray<readonly [UgcReason, string]>;

export const reportLabels = {
  review: 'Denunciar opinión',
  reply: 'Denunciar respuesta',
  review_author: 'Denunciar autor',
  store_author: 'Denunciar tienda',
} as const satisfies Record<UgcTarget, string>;

export const reviewControlKey = (id: string) => ['ugc-state', id] as const;
export type ReviewSource = 'review' | 'reply';
export function reviewChoices(review: PublicReview, source: ReviewSource) {
  const reply = source === 'reply';
  if (reply ? !review.reply_body?.trim() : review.mine !== false) return null;
  return {
    source,
    author: reply ? ('store_author' as const) : ('review_author' as const),
    block: reply ? 'Bloquear respuestas' : 'Bloquear autor',
    description: reply
      ? 'Dejarás de ver las respuestas de esta tienda. Podrás seguir comprando en ella.'
      : 'Dejarás de ver las opiniones de esta persona. Sus calificaciones seguirán contando en el promedio.',
  };
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validId = (id: unknown): id is string => typeof id === 'string' && uuid.test(id);

export type ReportDraft = Readonly<{ reason: UgcReason; detail: string }>;
type Pending = ReportDraft & { readonly id: string };
type Capture = Parameters<typeof runUgcActor>[2];
class ReviewSafetyError extends Error {}
const unavailable = () => new ReviewSafetyError('No se pudo comprobar el contenido. Actualiza las opiniones.');
function enabled(value: UgcStatus) {
  if (value?.enabled !== true)
    throw new ReviewSafetyError('Los controles de opiniones no están disponibles en este momento.');
  if (
    !Array.isArray(value.blocks) ||
    !value.blocks.every(
      (b) => validId(b?.id) && typeof b.label === 'string' && (b.kind === 'store' || b.kind === 'user'),
    )
  )
    throw new ReviewSafetyError('No se pudieron consultar tus bloqueos. Vuelve a intentarlo.');
  return value.blocks;
}
function errorCode(e: unknown) {
  const problem = e as { code?: string; cause?: { hint?: string } } | null;
  return problem?.cause?.hint ?? problem?.code ?? '';
}
export function reviewProblem(error: unknown, action: 'report' | 'status' | 'block' | 'unblock') {
  if (error instanceof ReviewSafetyError || error instanceof UgcActorChangedError) return error.message;
  switch (errorCode(error)) {
    case 'actor_changed':
    case 'auth_required':
      return 'Revisa tu sesión y vuelve a abrir esta opción.';
    case 'ugc_not_enabled':
      return 'Los controles de opiniones no están disponibles en este momento.';
    case 'rate_limited':
      return 'Alcanzaste el límite de intentos. Vuelve a intentarlo más tarde.';
    case 'forbidden':
    case 'invalid_input':
    case 'not_found':
      return action === 'unblock'
        ? 'Actualiza tus bloqueos y comprueba si sigue en la lista.'
        : 'Esta acción no está disponible para este contenido.';
  }
  return action === 'report'
    ? 'No pudimos confirmar el envío. Vuelve a intentarlo con la misma denuncia.'
    : action === 'status'
      ? 'No pudimos consultar tus opciones. Revisa la conexión.'
      : 'No pudimos confirmar el cambio. Revisa tus bloqueos antes de repetirlo.';
}

/** One in-memory journal per signed-in session. An uncertain report is immutable, even after closing its sheet.
 * Never queue a write, save private text on disk or replay an intent on reconnect. */
export function createReviewActions(capture: Capture, makeId: () => string) {
  let owner: string | null = null;
  let generation = 0;
  const journal = new Map<string, Pending>();
  const sending = new Set<string>();
  function session(actor: string | null) {
    if (owner === actor) return;
    generation++;
    owner = actor;
    journal.clear();
    sending.clear();
  }
  function execute<T>(actor: string, op: Parameters<typeof runUgcActor<T>>[3]) {
    const started = generation;
    return runUgcActor(actor, () => actor === owner && started === generation, capture, op);
  }
  async function once<T>(actor: string, key: string, op: Parameters<typeof runUgcActor<T>>[3]) {
    if (actor !== owner) throw new UgcActorChangedError();
    const started = generation;
    if (sending.has(key)) throw new ReviewSafetyError('Espera a que termine la solicitud anterior.');
    sending.add(key);
    try {
      return await execute<T>(actor, op);
    } finally {
      if (started === generation) sending.delete(key);
    }
  }
  function canAct(review: PublicReview, target: UgcTarget) {
    return (
      validId(review.id) &&
      !!reviewChoices(review, target === 'review' || target === 'review_author' ? 'review' : 'reply')
    );
  }
  return {
    session,
    blocks: (actor: string) => execute<UgcBlock[]>(actor, async (api) => enabled(await api.ugc.status())),
    pending: (actor: string, reviewId: string, target: UgcTarget): ReportDraft | undefined => {
      const value = actor === owner ? journal.get(reviewId + ':' + target) : undefined;
      return value && { reason: value.reason, detail: value.detail };
    },
    async report(actor: string, review: PublicReview, target: UgcTarget, draft: ReportDraft) {
      if (!Object.hasOwn(reportLabels, target) || !canAct(review, target)) throw unavailable();
      const reason = draft.reason,
        detail = draft.detail.trim();
      if (!reviewReasons.some(([v]) => v === reason) || detail.length > 1000)
        throw new ReviewSafetyError('Elige un motivo y escribe hasta 1.000 caracteres.');
      const key = review.id + ':' + target;
      return once(actor, key, async (api, check) => {
        const saved = journal.get(key);
        if (saved && (saved.reason !== reason || saved.detail !== detail))
          throw new ReviewSafetyError('Comprueba primero el envío anterior sin cambiar los datos.');
        if (!saved && journal.size >= 32)
          throw new ReviewSafetyError('Hay varios envíos sin confirmar. Comprueba los anteriores antes de continuar.');
        enabled(await api.ugc.status());
        await check();
        const intent = saved ?? Object.freeze({ id: makeId(), reason, detail });
        if (!validId(intent.id)) throw unavailable();
        journal.set(key, intent);
        try {
          const receipt = await api.ugc.report(review.id, target, intent.reason, intent.detail || null, intent.id);
          await check();
          if (!validId(receipt?.id) || !['open', 'resolved'].includes(receipt.status)) throw new Error('receipt');
          journal.delete(key);
          return receipt;
        } catch (error) {
          // A transport failure or an invalid receipt is not evidence of a rejection.
          if (
            !saved &&
            journal.get(key) === intent &&
            ['rate_limited', 'not_found', 'invalid_input', 'forbidden', 'ugc_not_enabled'].includes(errorCode(error))
          )
            journal.delete(key);
          throw error;
        }
      });
    },
    async block(actor: string, review: PublicReview, source: ReviewSource) {
      const choice = reviewChoices(review, source);
      if (!validId(review.id) || !choice) throw unavailable();
      return once(actor, 'visibility', async (api, check) => {
        enabled(await api.ugc.status());
        await check();
        const receipt = await api.ugc.block(review.id, choice.author);
        if (
          receipt?.blocked !== true ||
          !validId(receipt.id) ||
          receipt.kind !== (source === 'reply' ? 'store' : 'user')
        )
          throw new Error('receipt');
        return receipt;
      });
    },
    async unblock(actor: string, expected: UgcBlock) {
      if (!validId(expected?.id)) throw unavailable();
      return once(actor, 'visibility', async (api, check) => {
        const current = enabled(await api.ugc.status()).find((b) => b.id === expected.id);
        if (!current || current.kind !== expected.kind || current.label !== expected.label)
          throw new ReviewSafetyError('Tus bloqueos cambiaron. Comprueba la lista antes de continuar.');
        await check();
        const receipt = await api.ugc.unblock(expected.id);
        if (receipt?.blocked !== false || receipt.id !== expected.id) throw new Error('receipt');
        return receipt;
      });
    },
  };
}
