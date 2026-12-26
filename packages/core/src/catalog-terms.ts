/** The search RPC accepts alphanumeric tokens. Keep the original text in history and the field. */
export function catalogTerms(input: string) {
  const query = input.trim().normalize('NFC');
  if (query.includes('@')) return query;
  return query.replace(/[\p{Pd}−_/]+/gu, ' ').replace(/\s+/g, ' ').trim() || query;
}
