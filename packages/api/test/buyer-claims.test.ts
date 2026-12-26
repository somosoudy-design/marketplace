import { describe, expect, it } from 'vitest';
import {
  buyerVisibleMessages,
  reconcileBuyerText,
  canReportDelivery,
  currentBuyerCase,
  caseIsActive,
  replyDeadline,
  interventionAvailable,
  sameBuyerCase,
  validClaimText,
  validClaimReason,
  buyerCaseView,
  caseFromNotification,
  type BuyerCase,
  type BuyerCaseView,
  type BuyerSession,
} from '../src/buyer-claims';

const start = '2026-12-21T14:00:00Z',
  deadline = Date.parse(start) + 2 * 3600_000;
const delivery = { id: 'd', status: 'delivered', store_id: 's', stores: { name: 'Tienda' } };
const base: BuyerCase = {
  id: 'c',
  number: 'R-00',
  buyer_id: 'buyer',
  order_id: 'o',
  created_at: start,
  updated_at: start,
  fulfillment_id: 'd',
  status: 'open',
  reason: 'other',
  store_id: 's',
  resolution: null,
};
const view: BuyerCaseView = {
  delivery,
  order: { id: 'o', number: 'P-0', status: 'delivered', buyer_id: 'buyer', fulfillments: [delivery] },
  current: base,
  cases: [base],
  canOpen: false,
};
describe('conversación de una entrega', () => {
  it('comprueba el plazo incluso en la misma pantalla y nunca espera al reloj si la tienda ya respondió', () => {
    expect(replyDeadline(start, 2)).toBe(deadline);
    expect(replyDeadline(start, undefined)).toBeNull();
    expect(replyDeadline('ayer', 48)).toBeNull();
    expect(replyDeadline(start, -1)).toBeNull();
    expect(interventionAvailable(base, 2, deadline - 1)).toBe(false);
    expect(interventionAvailable(base, 2, deadline)).toBe(true);
    expect(interventionAvailable({ ...base, status: 'seller_responded' }, undefined, deadline - 1)).toBe(true);
    expect(interventionAvailable({ ...base, status: 'escalated' }, 1, deadline)).toBe(false);
  });
  it('no inventa una entrega para un pedido pendiente o cancelado', () => {
    expect(canReportDelivery('in_transit', 'in_progress')).toBe(true);
    expect(canReportDelivery('delivered', 'cancelled')).toBe(false);
    expect(canReportDelivery('pending', 'placed')).toBe(false);
    expect(canReportDelivery('ready_for_pickup', 'in_progress')).toBe(true);
  });
  it('selecciona el caso abierto de la entrega aunque haya otros cerrados', () => {
    const other = { ...base, id: 'other', fulfillment_id: 'other' };
    const closed = { ...base, id: 'old', status: 'rejected' } as const;
    expect(caseIsActive('resolved')).toBe(false);
    expect(currentBuyerCase([other, closed, base], 'd')).toEqual(base);
    expect(currentBuyerCase([other, closed], 'd')).toEqual(closed);
    expect(currentBuyerCase([other], 'd')).toBeNull();
  });
  it('no muestra mensajes privados de tienda, de otro caso ni texto moderado', () => {
    const entry = { id: 1, claim_id: 'c', author_role: 'admin', body: 'texto privado', created_at: start };
    const messages = buyerVisibleMessages(
      [
        { ...entry, hidden: true },
        { ...entry, id: 2, audience: 'store_admin' },
        { ...entry, id: 3, claim_id: 'ajeno' },
        { ...entry, id: 4, body: 'Para el cliente', audience: 'buyer_admin' },
      ],
      'c',
    );
    expect(messages.map((m) => m.id)).toEqual([1, 4]);
    expect(JSON.stringify(messages)).not.toContain('texto privado');
  });
  it('el motivo se elige expresamente y los caracteres se cuentan sin espacios laterales', () => {
    expect(validClaimReason('')).toBe(false);
    expect(validClaimReason('constructor')).toBe(false);
    expect(validClaimReason('damaged')).toBe(true);
    expect(validClaimText('   123456789 ', true)).toBe(false);
    expect(validClaimText('1234567890', true)).toBe(true);
    expect(validClaimText(' ', false)).toBe(false);
    expect(validClaimText('a'.repeat(2001), false)).toBe(false);
    expect(validClaimText('📦'.repeat(5), true)).toBe(false);
  });
  it('un cambio de pedido, de cuenta, de entrega o de caso exige volver a leer', () => {
    expect(sameBuyerCase(view, { ...view })).toBe(true);
    expect(sameBuyerCase(view, { ...view, order: { ...view.order, buyer_id: 'other' } })).toBe(false);
    expect(sameBuyerCase(view, { ...view, delivery: { ...delivery, store_id: 'other' } })).toBe(false);
    expect(sameBuyerCase(view, { ...view, current: { ...base, updated_at: 'new' } })).toBe(false);
    expect(sameBuyerCase(view, { ...view, current: null })).toBe(false);
  });
  it('rechaza enlaces inválidos antes de consultar una cuenta', async () => {
    const fake = {} as BuyerSession;
    await expect(caseFromNotification(fake, 'a', '../../')).rejects.toThrow('en tu cuenta');
    await expect(buyerCaseView(fake, 'a', '../../')).rejects.toThrow('en tu cuenta');
  });
});

it('solo se descarta el borrador si aparece como un mensaje nuevo del comprador en el hilo previsto', () => {
  const empty = { ...view, current: null, cases: [], canOpen: true };
  const attempt = { type: 'open', reason: base.reason, text: 'Consulta de ejemplo', agreed: null } as const;
  const message = { id: 1, claim_id: base.id, author_role: 'buyer', created_at: start, body: attempt.text };
  expect(reconcileBuyerText(empty, view, attempt, [], [message])).toBe('found');
  expect(reconcileBuyerText(empty, view, attempt, [message], [message])).toBe('changed');
  expect(reconcileBuyerText(empty, view, attempt, [], [{ ...message, author_role: 'seller' }])).toBe('changed');
  expect(reconcileBuyerText(empty, empty, attempt, [], [])).toBe('review');
  expect(reconcileBuyerText(empty, view, attempt, [], [{ ...message, body: 'Otra consulta' }])).toBe('changed');
});
