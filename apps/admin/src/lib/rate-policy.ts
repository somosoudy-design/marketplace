import { decimalInput } from './decimal-input';
const integerWithin = (raw: string, min: number, max: number) =>
  /^\d+$/.test(raw.trim()) && Number(raw) >= min && Number(raw) <= max;
export function manualRateInput(rate: string, minutes: string, note: string) {
  const amount = decimalInput(rate, 8);
  const rateError = amount == null || amount <= 0 ? 'Usa una tasa positiva con hasta ocho decimales.' : null;
  const timeError = integerWithin(minutes, 5, 2147483647) ? null : 'Indica al menos 5 minutos, sin decimales.';
  const noteError = note.trim() ? null : 'Indica por qué se necesita la tasa manual.';
  return {
    rateError,
    timeError,
    noteError,
    value:
      rateError || timeError || noteError || amount == null
        ? null
        : { rate: amount, minutes: Number(minutes), note: note.trim() },
  };
}

/** Form validation only. The server remains the authority for rate selection and amounts. */
export type RatePolicyDraft = { primary: string; fallbacks: string; margin: string; maxAge: string; rounding: string };
export type RatePolicySource = { code: string; pair: string; enabled: boolean };

export function ratePolicyPayload(pair: string, draft: RatePolicyDraft, sources: RatePolicySource[]) {
  const primary = draft.primary.trim();
  const fallbacks = draft.fallbacks
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const selected = [primary, ...fallbacks];
  const usable = sources.filter((source) => source.pair === pair || source.pair === '*');
  if (!primary || !usable.some((source) => source.code === primary)) {
    throw new Error(`Selecciona una fuente principal compatible con ${pair}.`);
  }
  const unknown = fallbacks.filter((code) => !usable.some((source) => source.code === code));
  if (unknown.length) throw new Error(`Fuentes no compatibles con ${pair}: ${unknown.join(', ')}.`);
  if (new Set(selected).size !== selected.length)
    throw new Error('Usa cada fuente una sola vez entre principal y respaldos.');
  if (!usable.some((source) => source.enabled && selected.includes(source.code))) {
    throw new Error('Activa al menos una de las fuentes seleccionadas antes de guardar.');
  }
  const margin = decimalInput(draft.margin, 3);
  if (margin == null || margin < 0 || margin > 20) {
    throw new Error('Usa un margen del 0 al 20 % con hasta tres decimales.');
  }
  const maxAge = Number(draft.maxAge);
  if (!integerWithin(draft.maxAge, 5, 2147483647)) {
    throw new Error('La antigüedad debe ser un número entero de al menos 5 minutos.');
  }
  const rounding = Number(draft.rounding);
  if (!integerWithin(draft.rounding, 0, 8)) {
    throw new Error('Los decimales deben ser un número entero entre 0 y 8.');
  }
  return {
    primary_source: primary,
    fallback_sources: fallbacks,
    margin_pct: margin,
    max_age_minutes: maxAge,
    rounding_decimals: rounding,
  };
}
