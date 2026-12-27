import { isOfficialStoreAlias } from '@kora/core';
import { koraForActor, db, run } from './kora';
import type { BoundPanel } from './panel-decision';
import type { PanelAccount } from './account-review';

export type StoreStatus = 'active' | 'pending' | 'suspended';
export type StoreOverview = {
  id: string;
  slug: string;
  name: string;
  status: StoreStatus;
  kind: 'platform' | 'seller';
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  logo_path: string | null;
  products: { count: number }[];
  store_members: { count: number }[];
};
export type TeamRole = 'owner' | 'staff';
export type TeamMember = { store_id: string; user_id: string; role: TeamRole };
export const roleName = (role: TeamRole) => (role === 'owner' ? 'Dueño' : 'Equipo');
export type TeamStore = Pick<StoreOverview, 'id' | 'name' | 'slug'>;
export const normalized = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
export const address = (v: string) =>
  normalized(v)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export const emailOk = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
export function addressProblem(slug: string) {
  if (slug.length < 3 || slug.length > 40) return 'Usa de 3 a 40 letras o números, separados por guiones si quieres.';
  if (isOfficialStoreAlias(slug)) return 'Esta dirección está reservada para MAYAMI. Elige otra.';
  return null;
}
export const directoryUpdates = [
  'admin-stores',
  'admin-users',
  'stores-index',
  'my-stores',
  'admin-store-profile',
  'store-team',
  'admin-dashboard',
  'panel-access',
];

type Commission = {
  id: string;
  store_id: string | null;
  rate_pct: string | number;
  category_id: string | null;
  active: boolean;
};
type Query = {
  range(
    a: number,
    b: number,
  ): { abortSignal(signal: AbortSignal): PromiseLike<{ data: unknown; error: unknown; count?: number | null }> };
};
const part = 250;
// Fetch small projections, never a blanket select of the store or the members.
// The directory, including accent-insensitive searches, spans all server pages.
export async function batches<T>(build: () => Query, key: (value: T) => string, signal: AbortSignal) {
  const values: T[] = [];
  const seen = new Set<string>();
  let total: number | null = null;
  const stale = () => new Error('La lista cambió durante la consulta. Actualízala para continuar.');
  for (;;) {
    const start = values.length;
    const res = await build()
      .range(start, start + part - 1)
      .abortSignal(signal);
    const rows = await run<T[]>(Promise.resolve(res));
    if (res.count != null) {
      if (total != null && total !== res.count) throw stale();
      total = res.count;
    }
    if (!Array.isArray(rows) || (!rows.length && total !== null && total > start)) throw stale();
    for (const row of rows) {
      const id = key(row);
      if (!id || seen.has(id)) throw stale();
      seen.add(id);
      values.push(row);
    }
    if (total == null ? rows.length < part : values.length >= total) break;
  }
  return values;
}
export async function readDirectory(actor: string, signal: AbortSignal) {
  const bound = await koraForActor(actor);
  const rows = await batches<StoreOverview>(
    () =>
      db('stores', bound.client)
        .select(
          'id,name,slug,status,kind,created_at,updated_at,is_demo,logo_path,products(count),store_members(count)',
          { count: 'exact' },
        )
        .order('created_at', { ascending: false })
        .order('id'),
    (s) => s.id,
    signal,
  );
  await bound.assertCurrent();
  return rows;
}
export async function readBaseRates(actor: string, signal: AbortSignal) {
  const bound = await koraForActor(actor);
  const [rules, base] = await Promise.all([
    batches<Commission>(
      () =>
        db('commission_rules', bound.client)
          .select('id,store_id,rate_pct,category_id,active', { count: 'exact' })
          .eq('active', true)
          .is('category_id', null)
          .order('id'),
      (r) => r.id,
      signal,
    ),
    run<{ value: unknown } | null>(
      db('app_settings', bound.client)
        .select('value')
        .eq('key', 'commission.default_pct')
        .abortSignal(signal)
        .maybeSingle(),
    ),
  ]);
  await bound.assertCurrent();
  return { rules, base: base?.value };
}
export function baseCommission(s: StoreOverview, data?: Awaited<ReturnType<typeof readBaseRates>>) {
  if (s.kind === 'platform') return 'Tienda propia';
  if (!data) return null;
  const specific = data.rules.filter((r) => r.active && r.store_id === s.id && !r.category_id);
  const priority = specific.length ? specific : data.rules.filter((r) => r.active && !r.store_id && !r.category_id);
  if (priority.length > 1) return 'Revisar reglas';
  const rate = priority.length ? priority[0]?.rate_pct : data.base;
  if (
    (typeof rate !== 'number' && typeof rate !== 'string') ||
    !String(rate).trim() ||
    !Number.isFinite(Number(rate)) ||
    Number(rate) < 0 ||
    Number(rate) > 60
  )
    return null;
  return (
    Number(rate).toLocaleString('es-VE', { maximumFractionDigits: 3 }) + ' %' + (specific.length ? '' : ' general')
  );
}
export async function readTeam(bound: BoundPanel, store: TeamStore, signal = new AbortController().signal) {
  const rows = await batches<TeamMember>(
    () =>
      db('store_members', bound.client)
        .select('store_id,user_id,role', { count: 'exact' })
        .eq('store_id', store.id)
        .order('user_id'),
    (m) => m.user_id,
    signal,
  );
  if (rows.some((m) => m.store_id !== store.id || !['staff', 'owner'].includes(m.role)))
    throw new Error('Vuelve a consultar el equipo.');
  await bound.assertCurrent();
  return rows;
}
export async function assignMember(bound: BoundPanel, store: TeamStore, person: PanelAccount, role: TeamRole) {
  if (!person.email) throw new Error('Falta el correo de la cuenta.');
  await bound.assertCurrent();
  const id = await run<string>(
    bound.client.rpc('add_store_member', { p_store_id: store.id, p_email: person.email, p_role: role }),
  );
  if (id !== person.id) throw new Error('No se pudo verificar la persona.');
  const members = await readTeam(bound, store);
  if (!members.some((m) => m.user_id === id && m.role === role)) throw new Error('No se pudo verificar el equipo.');
}

export function storeSearch(query: string) {
  return normalized(query)
    .replace(/^(?:https?:\/\/)?(?:www\.)?mayami\.app\/tienda\//, '')
    .replace(/^\/?tienda\//, '')
    .split(/[?#]/)[0]!
    .replace(/\/$/, '');
}
