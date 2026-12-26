/** Price filters use USD. Both decimal keyboards are common in Venezuela.
 * An incomplete or ambiguous amount must not silently broaden a search. */
export function catalogAmount(raw?: string | string[]) {
  if (Array.isArray(raw)) return null;
  const input = raw?.trim();
  if (!input) return undefined;
  const value = /^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(input)
    ? input.replaceAll('.', '')
    : /^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(input)
      ? input.replaceAll(',', '')
      : input;
  if (!/^(?:\d{1,10}(?:[.,]\d{1,2})?|[.,]\d{1,2})$/.test(value)) return null;
  return Number(value.replace(',', '.'));
}

export function priceRange(from?: string | string[], to?: string | string[]) {
  const start = catalogAmount(from);
  const end = catalogAmount(to);
  const malformed = start === null || end === null;
  const reversed = start != null && end != null && start > end;
  const issue = malformed
    ? 'Usa un monto positivo o cero, con hasta dos decimales. Ej. 19,90.'
    : reversed
      ? 'El precio máximo debe ser igual o mayor al mínimo.'
      : null;
  return {
    minimum: start ?? undefined,
    maximum: end ?? undefined,
    issue,
    invalid: !!issue,
    field: start === null ? ('min' as const) : ('max' as const),
  };
}
