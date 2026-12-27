import { describe, it, expect, vi } from 'vitest';
import type { Api, PublicReview, UgcBlock } from '../src';
import { createReviewActions, reviewChoices, reviewProblem, type ReportDraft } from '../src/review-safety';

const id = (n: number) => '80000000-2000-4000-8000-' + String(n).padStart(12, '0');
const block: UgcBlock = { id: id(7), kind: 'user', label: 'Comprador', created_at: '2026-12-01' };
const review: PublicReview = {
  id: id(11),
  mine: false,
  rating: 4,
  created_at: block.created_at,
  author: 'Comprador',
  body: 'Bien',
  reply_body: 'Gracias',
};
const draft: ReportDraft = { reason: 'fraud', detail: '  Detalle  ' };
const report = { id: id(14), status: 'open' };

function context() {
  const status = vi.fn(async () => ({ enabled: true, blocks: [block] }));
  const send = vi.fn(async () => report);
  const hide = vi.fn(async () => ({ id: block.id, kind: 'user', blocked: true }));
  const undo = vi.fn(async () => ({ id: block.id, blocked: false }));
  const client = { ugc: { status, report: send, block: hide, unblock: undo } } as unknown as Api;
  const assertCurrent = vi.fn(async () => {});
  const capture = vi.fn(async () => ({ api: client, assertCurrent }));
  let nonce = 0;
  const makeId = vi.fn(() => id(++nonce));
  const actions = createReviewActions(capture, makeId);
  actions.session('a');
  const flag = (d = draft) => actions.report('a', review, 'review', d);
  return { actions, client, status, send, hide, undo, capture, makeId, assertCurrent, flag };
}
describe('Opciones de una opinión', () => {
  it('separa la respuesta de la opinión y nunca infiere propiedad a partir del nombre', () => {
    for (const mine of [true, undefined]) expect(reviewChoices({ ...review, mine }, 'review')).toBeNull();
    expect(reviewChoices({ ...review, mine: true }, 'reply')?.author).toBe('store_author');
    expect(reviewChoices({ ...review, reply_body: ' ' }, 'reply')).toBeNull();
    expect(reviewChoices(review, 'review')?.author).toBe('review_author');
  });
  it('no reutiliza los permisos del último menú', async () => {
    const { status, send, hide, undo, actions, flag } = context();
    expect(await actions.blocks('a')).toEqual([block]);
    status.mockResolvedValue({ enabled: false, blocks: [] });
    await expect(flag()).rejects.toThrow('no están disponibles');
    await expect(actions.block('a', review, 'review')).rejects.toThrow();
    await expect(actions.unblock('a', block)).rejects.toThrow();
    expect([send, hide, undo].every((fn) => !fn.mock.calls.length)).toBe(true);
  });
  it('no manda denuncias propias, sin origen, sin motivo o demasiado largas', async () => {
    const { actions, send, status, flag } = context();
    await expect(actions.report('a', { ...review, mine: true }, 'review_author', draft)).rejects.toThrow();
    await expect(actions.report('a', { ...review, id: 'otro' }, 'review', draft)).rejects.toThrow();
    await expect(actions.report('a', { ...review, reply_body: null }, 'reply', draft)).rejects.toThrow();
    await expect(flag({ ...draft, detail: 'X'.repeat(1001) })).rejects.toThrow();
    await expect(flag({ ...draft, reason: 'invalid' as never })).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
  });
  it('conserva el identificador y el texto exacto tras un corte y no los mezcla con la respuesta', async () => {
    const { actions, send, makeId, flag } = context();
    send.mockRejectedValueOnce(new TypeError('offline'));
    await expect(flag()).rejects.toThrow();
    expect(actions.pending('a', review.id, 'review')).toEqual({ reason: 'fraud', detail: 'Detalle' });
    expect(actions.pending('b', review.id, 'review')).toBeUndefined();
    expect(actions.pending('a', review.id, 'reply')).toBeUndefined();
    await expect(flag({ ...draft, reason: 'spam' })).rejects.toThrow();
    expect(send).toHaveBeenCalledTimes(1);
    expect(await flag()).toEqual(report);
    expect(send).toHaveBeenNthCalledWith(1, review.id, 'review', 'fraud', 'Detalle', id(1));
    expect(send).toHaveBeenNthCalledWith(2, review.id, 'review', 'fraud', 'Detalle', id(1));
    expect(makeId).toHaveBeenCalledTimes(1);
    expect(actions.pending('a', review.id, 'review')).toBeUndefined();
    await actions.report('a', review, 'store_author', { ...draft, detail: ' ' });
    expect(send).toHaveBeenLastCalledWith(review.id, 'store_author', 'fraud', null, id(2));
  });
  it('no acusa recibo sin confirmación y conserva la clave ante errores posteriores', async () => {
    const { actions, send, flag } = context();
    send.mockResolvedValueOnce({ ...report, status: 'invalid' });
    await expect(flag()).rejects.toThrow();
    send.mockRejectedValueOnce({ code: 'rate_limited' });
    await expect(flag()).rejects.toBeDefined();
    expect(actions.pending('a', review.id, 'review')).toBeTruthy();
    await flag();
    expect(send).toHaveBeenLastCalledWith(review.id, 'review', 'fraud', 'Detalle', id(1));
  });
  it('permite corregir un rechazo confirmado del primer envío sin revelar el error bruto', async () => {
    const { actions, send, flag } = context();
    const cause = { code: 'invalid_input', message: 'detalle interno' };
    send.mockRejectedValueOnce(cause);
    await expect(flag()).rejects.toBeDefined();
    expect(actions.pending('a', review.id, 'review')).toBeUndefined();
    expect(reviewProblem(cause, 'report')).not.toContain(cause.message);
    await flag({ ...draft, reason: 'other' });
    expect(send).toHaveBeenLastCalledWith(review.id, 'review', 'other', 'Detalle', id(2));
  });
  it('evita el doble toque incluso antes de obtener el acceso', async () => {
    const { actions, send, hide, flag } = context();
    const pair = await Promise.allSettled([flag(), flag()]);
    expect(pair.map((v) => v.status)).toEqual(['fulfilled', 'rejected']);
    expect(send).toHaveBeenCalledTimes(1);
    await Promise.allSettled([actions.block('a', review, 'review'), actions.block('a', review, 'reply')]);
    expect(hide).toHaveBeenCalledTimes(1);
  });
  it('descarta instrucciones antiguas al cambiar de cuenta y volver', async () => {
    const { actions, status, send, flag } = context();
    status.mockImplementationOnce(async () => {
      actions.session('b');
      actions.session('a');
      return { enabled: true, blocks: [] };
    });
    await expect(flag()).rejects.toThrow('cuenta cambió');
    expect(send).not.toHaveBeenCalled();
    send.mockRejectedValueOnce(new TypeError('offline'));
    await expect(flag()).rejects.toThrow();
    actions.session(null);
    actions.session('a');
    expect(actions.pending('a', review.id, 'review')).toBeUndefined();
  });
  it('no confirma envíos de otra sesión ni reasigna el token', async () => {
    const { actions, send, flag, capture } = context();
    send.mockImplementationOnce(async () => {
      actions.session('b');
      return report;
    });
    await expect(flag()).rejects.toThrow('cuenta cambió');
    expect(actions.pending('b', review.id, 'review')).toBeUndefined();
    await expect(actions.blocks('a')).rejects.toThrow();
    expect(capture).toHaveBeenCalledTimes(1);
    expect(capture).toHaveBeenCalledWith('a');
  });
  it('solo envía la referencia de la opinión y el origen correcto al bloquear', async () => {
    const { actions, hide } = context();
    await actions.block('a', review, 'review');
    expect(hide).toHaveBeenCalledWith(review.id, 'review_author');
    hide.mockResolvedValueOnce({ id: id(8), kind: 'store', blocked: true });
    await actions.block('a', { ...review, mine: true }, 'reply');
    expect(hide).toHaveBeenLastCalledWith(review.id, 'store_author');
    await expect(actions.block('a', review, 'reply')).rejects.toThrow();
    await expect(actions.block('a', { ...review, mine: true }, 'review')).rejects.toThrow();
    expect(hide).toHaveBeenCalledTimes(3);
  });
  it('solo revierte un registro del propio listado comprobado de nuevo', async () => {
    const { actions, undo, status } = context();
    await expect(actions.unblock('a', { ...block, id: id(9) })).rejects.toThrow();
    await expect(actions.unblock('a', { ...block, label: 'Otro' })).rejects.toThrow();
    await expect(actions.unblock('a', { ...block, kind: 'store' })).rejects.toThrow();
    expect(undo).not.toHaveBeenCalled();
    await actions.unblock('a', block);
    expect(undo).toHaveBeenCalledWith(block.id);
    undo.mockResolvedValueOnce({ id: id(9), blocked: false });
    await expect(actions.unblock('a', block)).rejects.toThrow();
    status.mockResolvedValueOnce({ enabled: true, blocks: [{ ...block, id: 'roto' }] });
    await expect(actions.blocks('a')).rejects.toThrow();
  });
});
