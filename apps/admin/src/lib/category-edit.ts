import type { Category } from '@kora/api';
import { type PhotoTone } from '@kora/design-tokens';

export type CategoryDraft = Pick<Category, 'name' | 'parent_id' | 'slug' | 'tone' | 'risk_level' | 'icon'> & {
  sort: string;
};
export const tones: Record<PhotoTone, string> = {
  sand: 'Arena',
  sage: 'Salvia',
  blush: 'Rosa',
  mist: 'Niebla',
  clay: 'Arcilla',
  lilac: 'Lila',
  night: 'Noche',
};
export const toneFor = (v: string): PhotoTone => (Object.hasOwn(tones, v) ? (v as PhotoTone) : 'sand');
export const categoryQuery = (v: string) =>
  v
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es');
export const linkFrom = (v: string) =>
  categoryQuery(v)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export function draftFor(c: Category | null, count: number): CategoryDraft {
  return {
    name: c?.name ?? '',
    slug: c?.slug ?? '',
    parent_id: c?.parent_id ?? null,
    icon: c?.icon ?? null,
    tone: c?.tone ?? 'sand',
    sort: String(c?.sort ?? count + 1),
    risk_level: c?.risk_level ?? 'low',
  };
}
export function validateCategory(d: CategoryDraft, base: Category | null, all: Category[]) {
  const slug = d.slug.trim() === base?.slug ? base.slug : linkFrom(d.slug.trim() || d.name);
  const name = d.name.trim();
  const len = Array.from(name).length;
  const pos = Number(d.sort.trim());
  const parent = all.find((row) => row.id === d.parent_id);
  const errors = {
    name: len < 2 || len > 60 ? 'Escribe de 2 a 60 caracteres.' : null,
    slug:
      slug.length < 2 || slug.length > 60
        ? 'El enlace necesita de 2 a 60 letras o números, con guiones opcionales.'
        : all.some((row) => row.slug === slug && row.id !== base?.id)
          ? 'Ya existe este enlace. Elige otro.'
          : null,
    parent_id:
      d.parent_id &&
      base?.parent_id !== d.parent_id &&
      (!parent || parent.parent_id || parent.id === base?.id || all.some((row) => row.parent_id === base?.id))
        ? 'Elige una categoría principal sin crear un ciclo.'
        : null,
    sort:
      !/^[-+]?\d+$/.test(d.sort.trim()) || !Number.isInteger(pos) || pos < -2147483648 || pos > 2147483647
        ? 'Escribe un número de orden entero.'
        : null,
  };
  return {
    errors,
    ok: !Object.values(errors).some(Boolean),
    value: { ...d, name, slug, sort: pos },
    linkChanged: !!base && slug !== base.slug,
  };
}
export function categoryTree(all: Category[], term: string) {
  const sorted = [...all].sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, 'es'));
  const query = categoryQuery(term);
  const byId = new Map(sorted.map((cat) => [cat.id, cat]));
  const result: { cat: Category; parent?: Category }[] = [];
  const seen = new Set<string>();
  function visit(cat: Category) {
    if (seen.has(cat.id)) return;
    seen.add(cat.id);
    const parent = cat.parent_id ? byId.get(cat.parent_id) : undefined;
    if (!query || categoryQuery([cat.name, cat.slug, parent?.name].join(' ')).includes(query))
      result.push({ cat, parent });
    sorted.filter((item) => item.parent_id === cat.id).forEach(visit);
  }
  sorted.filter((cat) => !cat.parent_id || !byId.has(cat.parent_id)).forEach(visit);
  sorted.forEach(visit);
  return result;
}
