import type { PhotoTone } from '@kora/design-tokens';

export type Collection = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  tone: PhotoTone;
  sort: number;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  collection_products: { count: number }[];
};
export type Member = { product_id: string; sort: number };
export type EditorialCard = {
  id: string;
  title: string;
  store_name: string;
  price_usd: number | null;
  image_path: string | null;
  moderation_status: string;
  store_status: string;
};
export type CollectionFields = Pick<Collection, 'title' | 'subtitle' | 'tone' | 'active' | 'starts_at' | 'ends_at'>;
export type EditorialDraft = {
  base: Collection[];
  section: Collection;
  members: Member[];
  order: string[];
  ids: string[];
  title: string;
  subtitle: string;
  active: boolean;
  tone: PhotoTone;
  starts: string;
  ends: string;
};
export type CollectionMove = { id: string; before: number; after: number };
export const toneLabel: Record<PhotoTone, string> = {
  sand: 'Arena',
  sage: 'Salvia',
  blush: 'Rubor',
  mist: 'Bruma',
  clay: 'Arcilla',
  lilac: 'Lila',
  night: 'Noche',
};
export const sectionSlug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '') || 'coleccion';
export const visibleCard = (c: EditorialCard) => c.moderation_status === 'published' && c.store_status === 'active';

const format = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Caracas',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export function venezuelaTime(value: string | null) {
  if (!value) return '';
  const parts = Object.fromEntries(format.formatToParts(new Date(value)).map((p) => [p.type, p.value]));
  return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute;
}
export function toInstant(input: string, previous: string | null) {
  if (!input) return null;
  if (previous && venezuelaTime(previous) === input) return previous;
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(input)) return undefined;
  const wall = Date.parse(input + 'Z');
  if (!Number.isFinite(wall)) return undefined;
  // Compute the zone offset for the chosen date, independent of the editor's device.
  let instant = wall;
  for (let n = 0; n < 2; n++) {
    const actual = venezuelaTime(new Date(instant).toISOString());
    if (actual === input) return new Date(instant).toISOString();
    instant += wall - Date.parse(actual + 'Z');
  }
  return undefined;
}
export function sectionState(c: Pick<Collection, 'active' | 'starts_at' | 'ends_at'>, now = Date.now()) {
  if (!c.active) return { label: 'Oculta', tone: 'neutral' as const };
  if (c.ends_at && Date.parse(c.ends_at) <= now) return { label: 'Finalizada', tone: 'neutral' as const };
  if (c.starts_at && Date.parse(c.starts_at) > now) return { label: 'Programada', tone: 'info' as const };
  return { label: 'Activa', tone: 'success' as const };
}
export function emptyDraft(base: Collection[], section: Collection, members: Member[]): EditorialDraft {
  return {
    base,
    section,
    members,
    order: base.map((c) => c.id),
    ids: members.map((m) => m.product_id),
    title: section.title,
    subtitle: section.subtitle ?? '',
    active: section.active,
    tone: section.tone,
    starts: venezuelaTime(section.starts_at),
    ends: venezuelaTime(section.ends_at),
  };
}
export function moveItem(ids: string[], from: number, delta: number) {
  const to = from + delta;
  if (from < 0 || from >= ids.length || to < 0 || to >= ids.length || to === from) return ids;
  const next = ids.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}
// Keep existing positions when possible. Removing a product must not rewrite all
// subsequent positions. Normalize tied positions only after an explicit move.
export function arrange(base: { id: string; sort: number }[], ids: string[], first = 0) {
  if (new Set(ids).size !== ids.length) throw new Error('Hay productos repetidos.');
  const originals = new Map(base.map((i) => [i.id, i.sort]));
  const targets = new Set(ids);
  const surviving = base.filter((i) => targets.has(i.id));
  const missing = base.filter((i) => !targets.has(i.id));
  const fresh = ids.filter((id) => !originals.has(id));
  const natural = [...surviving.map((i) => i.id), ...fresh];
  const moved = ids.some((id, i) => natural[i] !== id);
  const ranks = surviving.map((x) => x.sort);
  const last = ranks.at(-1) ?? first - 1;
  const renumber = (moved && ranks.some((r, i) => i > 0 && ranks[i - 1]! >= r)) || last + fresh.length > 2147483647;
  const changes: CollectionMove[] = [];
  const added: { id: string; sort: number }[] = [];
  ids.forEach((id, i) => {
    const before = originals.get(id);
    const next = renumber ? i + first : (ranks[i] ?? last + i - ranks.length + 1);
    if (before === undefined) added.push({ id, sort: next });
    else if (next !== before) changes.push({ id, before, after: next });
  });
  return { missing, changes, added };
}
export function inspectDraft(d: EditorialDraft) {
  const starts = toInstant(d.starts, d.section.starts_at),
    ends = toInstant(d.ends, d.section.ends_at);
  const title = d.title.trim();
  const errors = {
    title: title.length < 3 || title.length > 80 ? 'Usa entre 3 y 80 caracteres.' : null,
    starts: starts === undefined ? 'Revisa la fecha de inicio.' : null,
    ends:
      ends === undefined
        ? 'Revisa la fecha de fin.'
        : ends && starts && Date.parse(ends) <= Date.parse(starts)
          ? 'La fecha de fin debe ser posterior al inicio.'
          : null,
  };
  const values: Partial<CollectionFields> = {};
  if (title !== d.section.title.trim()) values.title = title;
  if (d.subtitle.trim() !== (d.section.subtitle ?? '').trim()) values.subtitle = d.subtitle.trim() || null;
  if (d.tone !== d.section.tone) values.tone = d.tone;
  if (d.active !== d.section.active) values.active = d.active;
  if (starts !== undefined && starts !== d.section.starts_at) values.starts_at = starts;
  if (ends !== undefined && ends !== d.section.ends_at) values.ends_at = ends;
  const sections = arrange(d.base, d.order, 1);
  const items = arrange(
    d.members.map((m) => ({ id: m.product_id, sort: m.sort })),
    d.ids,
  );
  const valid = !Object.values(errors).some(Boolean) && !sections.added.length && !sections.missing.length;
  const actions =
    Number(!!Object.keys(values).length) +
    items.changes.length +
    items.added.length +
    items.missing.length +
    sections.changes.length;
  return { values, errors, valid, sections, items, actions, dirty: !!actions || !valid };
}
