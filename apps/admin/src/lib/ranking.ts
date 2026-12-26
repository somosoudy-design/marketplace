export type Key =
  | 'affinity'
  | 'popularity'
  | 'freshness'
  | 'available'
  | 'editorial'
  | 'seen_penalty'
  | 'max_per_category'
  | 'max_per_store';
export const PARAMS: { key: Key; label: string; hint: string; cap?: boolean }[] = [
  {
    key: 'affinity',
    label: 'Afinidad con sus intereses',
    hint: 'Categorías que la persona vio, guardó o compró en los últimos 90 días.',
  },
  { key: 'popularity', label: 'Popularidad', hint: 'Ventas y visitas recientes en todo el catálogo.' },
  { key: 'freshness', label: 'Novedad', hint: 'Productos publicados en los últimos 45 días.' },
  { key: 'available', label: 'Entrega inmediata', hint: 'Productos con inventario listo para enviar.' },
  { key: 'editorial', label: 'Selección editorial', hint: 'Productos que están en una colección activa.' },
  {
    key: 'seen_penalty',
    label: 'Penalización por ya visto',
    hint: 'Resta a lo que la persona abrió varias veces en los últimos 3 días.',
  },
  {
    key: 'max_per_category',
    label: 'Máximo por categoría',
    hint: 'Productos de una misma categoría en una lista.',
    cap: true,
  },
  { key: 'max_per_store', label: 'Máximo por tienda', hint: 'Productos de una misma tienda en una lista.', cap: true },
];
// the values the platform ships with (default_config migration)
export const DEFAULTS: Record<Key, number> = {
  affinity: 3,
  popularity: 1.5,
  freshness: 0.8,
  available: 0.6,
  editorial: 0.7,
  seen_penalty: 0.5,
  max_per_category: 4,
  max_per_store: 5,
};

export type Ranking = Record<Key, string>;
export type RankingRow = { key: 'ranking'; value: Partial<Record<Key, number>>; updated_at: string };
export const show = (n: number) => String(n).replace('.', ',');
export const displayRanking = (source: RankingRow['value']) =>
  Object.fromEntries(PARAMS.map((p) => [p.key, show(source[p.key] ?? DEFAULTS[p.key])])) as Ranking;
export function rankingError(p: (typeof PARAMS)[number], raw: string) {
  const s = raw.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(s)) return 'Escribe un número.';
  const n = Number(s.replace(',', '.'));
  if (p.cap) return Number.isInteger(n) && n >= 1 && n <= 40 ? null : 'Un entero entre 1 y 40.';
  return n >= 0 && n <= 10 ? null : 'Entre 0 y 10.';
}
export function inspectRanking(base: RankingRow['value'], draft: Ranking) {
  const previous = displayRanking(base);
  const value = { ...base };
  const errors: Partial<Record<Key, string>> = {};
  const lines: { label: string; before: string; after: string }[] = [];
  for (const p of PARAMS) {
    const error = rankingError(p, draft[p.key]);
    if (error) {
      errors[p.key] = error;
      continue;
    }
    const next = Number(draft[p.key].replace(',', '.'));
    if (next !== (base[p.key] ?? DEFAULTS[p.key])) {
      value[p.key] = next;
      lines.push({ label: p.label, before: previous[p.key], after: show(next) });
    }
  }
  const valid = !Object.keys(errors).length;
  return {
    valid,
    dirty: !valid || lines.length > 0,
    errors,
    lines,
    value,
    defaults: valid && PARAMS.every((p) => (value[p.key] ?? DEFAULTS[p.key]) === DEFAULTS[p.key]),
  };
}
