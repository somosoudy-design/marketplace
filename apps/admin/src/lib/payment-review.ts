import { decimalInput } from './decimal-input';

export type ReviewMode = 'view' | 'full' | 'partial' | 'reject';
type Review =
  | { approve: true; options: { amountReceived?: number; reason?: string } }
  | { approve: false; options: { reason: string } };
type Result = { decision: Review; error: null } | { decision: null; error: string };

export function partialAmount(
  quoted: string | number,
  received: string,
): { amount: number; error: null } | { amount: null; error: string } {
  const total = decimalInput(String(quoted));
  if (!total || total <= 0) return { amount: null, error: 'Vuelve a consultar el monto de este pago.' };
  const amount = decimalInput(received);
  if (!amount || amount <= 0)
    return { amount: null, error: 'Escribe un monto mayor que cero con hasta dos decimales.' };
  if (amount > total)
    return { amount: null, error: 'El abono supera el monto esperado. Revisa el movimiento antes de continuar.' };
  if (amount === total)
    return { amount: null, error: 'El monto coincide con el total. Vuelve y elige Monto completo.' };
  return { amount, error: null };
}

// A missing amount is meaningful to review_payment. It must only occur on the
// explicit full-payment and rejection paths. The server computes all credits.
export function reviewDecision(
  mode: ReviewMode,
  quoted: string | number,
  received: string,
  note: string,
  rejection: string,
): Result {
  if (mode === 'view') return { decision: null, error: 'Elige una acción.' };
  if (mode === 'reject') {
    if (!rejection.trim()) return { decision: null, error: 'Explica al cliente por qué se rechaza el pago.' };
    return { decision: { approve: false, options: { reason: rejection.trim() } }, error: null };
  }
  if (mode === 'full') {
    const total = decimalInput(String(quoted));
    if (!total || total <= 0) return { decision: null, error: 'Vuelve a consultar el monto de este pago.' };
    return { decision: { approve: true, options: {} }, error: null };
  }
  const { amount, error } = partialAmount(quoted, received);
  if (amount == null) return { decision: null, error };
  if (!note.trim()) return { decision: null, error: 'Añade una nota interna sobre la diferencia.' };
  return { decision: { approve: true, options: { amountReceived: amount, reason: note.trim() } }, error: null };
}

export function reviewable(status: string) {
  return status === 'pending_verification' || status === 'processing';
}
