/** Exact decimal input at the precision of the destination column.
 * Omitted, grouped-only, ambiguous and non-finite values are never a number. */
export function decimalInput(raw: string, places = 2): number | null {
  if (!Number.isInteger(places) || places < 0 || places > 8) return null;
  const s = raw.trim();
  // Only a final decimal mark disambiguates a pasted thousands separator.
  const normalized = /^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(s)
    ? s.replaceAll('.', '')
    : /^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(s)
      ? s.replaceAll(',', '')
      : s;
  const parts = /^(\d+)(?:[.,](\d+))?$/.exec(normalized);
  if (!parts || (parts[2]?.length ?? 0) > places) return null;
  const units = Number(parts[1] + (parts[2] ?? '').padEnd(places, '0'));
  const amount = units / 10 ** places;
  return Number.isSafeInteger(units) && Math.round(amount * 10 ** places) === units ? amount : null;
}
