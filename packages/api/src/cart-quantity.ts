type Receipt = { variant_id: string; quantity: number };
type Summary = { line_count: number; groups: { lines: Receipt[] }[] };
type Access = {
  assertCurrent: () => Promise<void>;
  api: {
    cart: {
      setQuantity: (variantId: string, quantity: number) => Promise<unknown>;
      summaryReviewed: () => Promise<Summary>;
    };
  };
};

const units = (n: number) => (n === 1 ? '1 unidad' : n + ' unidades');

function accepted(variantId: string, requested: number, quantity: number) {
  return {
    variantId,
    quantity,
    notice:
      requested === quantity
        ? null
        : 'Pediste ' + units(requested) + '. El máximo disponible ahora es ' + units(quantity) + '.',
  };
}
function validReceipt(value: unknown, id: string, quantity: number): value is Receipt {
  if (!value || typeof value !== 'object') return false;
  const receipt = value as Partial<Receipt>;
  const n = receipt.quantity;
  return (
    receipt.variant_id === id &&
    typeof n === 'number' &&
    Number.isSafeInteger(n) &&
    (quantity === 0 ? n === 0 : n > 0 && n <= quantity)
  );
}
function confirmed(summary: Summary | null, id: string, quantity: number) {
  if (!summary || !Array.isArray(summary.groups) || summary.groups.some((g) => !Array.isArray(g?.lines))) return false;
  const lines = summary.groups.flatMap((g) => g.lines);
  if (
    // The reviewed summary counts delivery groups. Several options can travel together.
    summary.groups.length !== summary.line_count ||
    summary.groups.some((group) => !group.lines.length) ||
    lines.some((l) => !l?.variant_id || !Number.isSafeInteger(l.quantity) || l.quantity < 1)
  )
    return false;
  const unique = new Map(lines.map((l) => [l.variant_id, l.quantity]));
  return unique.size === lines.length && (unique.get(id) ?? 0) === quantity;
}

/** One absolute assignment only. The server may cap a quantity at current stock or per-order limits.
 * Never infer totals or repeat the write in response to an interrupted request. */
export async function changeCartQuantity(access: Access, variantId: string, quantity: number) {
  if (!variantId || !Number.isSafeInteger(quantity) || quantity < 0)
    throw Error('Revisa la cantidad antes de continuar.');
  await access.assertCurrent();
  let receipt: unknown;
  try {
    receipt = await access.api.cart.setQuantity(variantId, quantity);
  } catch {
    // A transport failure can happen after the row was saved.
  }
  await access.assertCurrent();
  if (validReceipt(receipt, variantId, quantity)) return accepted(variantId, quantity, receipt.quantity);
  const summary = await access.api.cart.summaryReviewed().catch(() => null);
  await access.assertCurrent();
  if (confirmed(summary, variantId, quantity)) return accepted(variantId, quantity, quantity);
  throw Error(
    quantity === 0
      ? 'No pudimos confirmar que se quitó el producto. Revisa tu carrito.'
      : 'No pudimos confirmar la cantidad. Revisa tu carrito.',
  );
}

/** A positive receipt confirms the server total, not necessarily the number requested.
 * Keep the same intent on malformed responses so a retry cannot create a second add. */
export function cartAdditionReceipt(variantId: string, value: unknown) {
  if (value && typeof value === 'object') {
    const row = value as Partial<Receipt & { replayed: boolean }>;
    if (
      row.variant_id === variantId &&
      typeof row.quantity === 'number' &&
      Number.isSafeInteger(row.quantity) &&
      row.quantity >= 1 &&
      row.quantity <= 100 &&
      typeof row.replayed === 'boolean'
    ) {
      return { variant_id: variantId, quantity: row.quantity, replayed: row.replayed };
    }
  }
  throw new Error('No pudimos confirmar la cantidad en el carrito. Revisa el carrito antes de continuar.');
}
