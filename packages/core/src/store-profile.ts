/** Shared by the web panel and the app. Never copy a previous version of a store into an update. */
type Value = string | number | boolean | null | { [key: string]: Value | undefined } | Value[];
interface StoreRow {
  id: string;
  name: string;
  tagline: string | null;
  description: string | null;
  contact_email: string | null;
  shipping_info: string | null;
  accent: string | null;
  logo_path: string | null;
  cover_path: string | null;
  policies: Value;
}
function policyMap({ policies }: StoreRow): { [key: string]: Value | undefined } {
  return policies && typeof policies === 'object' && !Array.isArray(policies) ? policies : {};
}
type Accent = keyof typeof accents;
export const accents = {
  jade: 'Jade',
  amber: 'Ámbar',
  coral: 'Coral',
  plum: 'Ciruela',
  ink: 'Tinta',
  sky: 'Cielo',
};
export const labels = {
  name: 'Nombre',
  tagline: 'Frase corta',
  description: 'Descripción',
  shipping_info: 'Información de envío',
  contact_email: 'Correo de contacto',
  returns: 'Cambios y devoluciones',
  warranty: 'Garantía',
  accent: 'Color de acento',
  logo: 'Logo',
  cover: 'Portada',
} as const;
export type Picture = 'logo' | 'cover';
export type Editable = keyof typeof labels;
type TextField = Exclude<Editable, Picture>;
export type ProfileFields = Record<Exclude<TextField, 'accent'>, string> & { accent: Accent };
export type ProfileChoice = Partial<Record<Editable, 'local' | 'current'>>;
export function profileFields(s: StoreRow): ProfileFields {
  const { returns, warranty } = policyMap(s);
  return {
    name: s.name,
    tagline: s.tagline ?? '',
    description: s.description ?? '',
    shipping_info: s.shipping_info ?? '',
    contact_email: s.contact_email ?? '',
    returns: typeof returns === 'string' ? returns : '',
    warranty: typeof warranty === 'string' ? warranty : '',
    accent: (s.accent && Object.hasOwn(accents, s.accent) ? s.accent : 'jade') as Accent,
  };
}
export function profilePatch(s: StoreRow, value: ProfileFields) {
  const initial = profileFields(s);
  const patch: Partial<
    Pick<StoreRow, 'name' | 'tagline' | 'contact_email' | 'description' | 'shipping_info'> & {
      accent: Accent;
      policies: { [key: string]: Value | undefined };
    }
  > = {};
  if (value.name.trim() !== initial.name.trim()) patch.name = value.name.trim();
  if (value.accent !== initial.accent) patch.accent = value.accent;
  for (const key of ['tagline', 'description', 'shipping_info', 'contact_email'] as const) {
    if (value[key].trim() !== initial[key].trim()) patch[key] = value[key].trim() || null;
  }
  for (const key of ['returns', 'warranty'] as const) {
    if (value[key].trim() === initial[key].trim()) continue;
    const policies = patch.policies ?? { ...policyMap(s) };
    if (value[key].trim()) policies[key] = value[key].trim();
    else delete policies[key];
    patch.policies = policies;
  }
  return patch;
}

/** Never replace the other editor's untouched values, including policies this form does not manage. */
export function compareProfile(
  base: StoreRow,
  draft: ProfileFields,
  images: Partial<Record<Picture, unknown>>,
  current: StoreRow,
  choices: ProfileChoice = {},
) {
  if (base.id !== current.id) throw new Error('La tienda cambió. Abre el perfil de la tienda correcta.');
  const original = profileFields(base);
  const latest = profileFields(current);
  const changed: Editable[] = [];
  const conflicts: Editable[] = [];
  const next = { ...draft };
  const discard: Picture[] = [];
  for (const key of Object.keys(latest) as TextField[]) {
    if (original[key] === latest[key]) continue;
    changed.push(key);
    const mine = draft[key].trim() !== original[key].trim() && draft[key].trim() !== latest[key].trim();
    if (mine) conflicts.push(key);
    if (!mine || choices[key] === 'current') Object.assign(next, { [key]: latest[key] });
  }
  for (const key of ['logo', 'cover'] as const) {
    const path = `${key}_path` as const;
    if (base[path] === current[path]) continue;
    changed.push(key);
    if (images[key]) conflicts.push(key);
    if (choices[key] === 'current') discard.push(key);
  }
  return { changed, conflicts, next, discard, ready: conflicts.every((key) => !!choices[key]) };
}
