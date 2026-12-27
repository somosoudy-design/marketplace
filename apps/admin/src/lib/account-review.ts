import type { KoraClient } from '@kora/api';
import { run, kora } from './kora';

export type PanelAccount = {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  blocked: boolean;
  roles: string[];
  stores: { id: string; name: string; role: string }[];
  deletion_status: string | null;
};
export type Deletion = {
  id: string;
  user_id: string;
  reason: string | null;
  status: string;
  cleanup_state?: string | null;
  requested_at: string;
  processed_at: string | null;
  notes: string | null;
};
export const accountLimit = 200;
export const pageSize = 25;

// admin_users is a JSON function, not a pageable table. Restrict its wildcard
// search to the literal text entered by the operator and expose its real limit.
export async function accounts(query: string, client: KoraClient = kora().client) {
  const literal = query.trim().replace(/[\\%_]/g, '\\$&');
  const rows = await run<PanelAccount[]>(
    client.rpc('admin_users', { p_query: literal || undefined, p_limit: accountLimit }),
  );
  if (
    !Array.isArray(rows) ||
    rows.some((u) => !u?.id || !Array.isArray(u.roles) || !Array.isArray(u.stores) || typeof u.blocked !== 'boolean')
  )
    throw new Error('No pudimos leer las cuentas. Vuelve a intentarlo.');
  return rows;
}
export async function accountById(id: string, client?: KoraClient) {
  const rows = await accounts(id, client);
  return rows.find((x) => x.id === id) ?? null;
}
export async function accountByEmail(email: string, client?: KoraClient) {
  const key = email.trim().toLowerCase();
  const rows = await accounts(key, client);
  const exact = rows.filter((x) => x.email?.trim().toLowerCase() === key);
  return exact.length === 1 ? exact[0]! : null;
}
export const accountName = (u: PanelAccount) => u.full_name?.trim() || u.email || 'Cuenta ' + u.id.slice(-8);
export function sameAccount(a: PanelAccount, b: PanelAccount | null) {
  return (
    !!b &&
    a.id === b.id &&
    a.email === b.email &&
    a.full_name === b.full_name &&
    a.blocked === b.blocked &&
    a.deletion_status === b.deletion_status &&
    a.roles.length === b.roles.length &&
    a.roles.every((r) => b.roles.includes(r))
  );
}
export function sameRequest(a: Deletion, b: Deletion | null) {
  return (
    !!b &&
    a.id === b.id &&
    a.user_id === b.user_id &&
    a.status === b.status &&
    a.reason === b.reason &&
    a.requested_at === b.requested_at &&
    a.processed_at === b.processed_at &&
    a.notes === b.notes &&
    a.cleanup_state === b.cleanup_state
  );
}
