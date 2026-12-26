import { migrateUgcQueries } from '@kora/api';

type Saved = { queryKey: readonly unknown[]; state: { data?: unknown } };
const shared = new Set(['categories', 'fulfillment-steps', 'support']);
const scoped = new Set(['home', 'profile', 'orders', 'addresses', 'favorites', 'notifications']);

// Older installations used an unscoped key for profiles, claims and the personalized
// feed. They cannot safely be reused. Retain explicitly owned orders and addresses.
export function canKeepOffline(key: readonly unknown[]) {
  const prefix = String(key[0]);
  const hasId = (id: unknown) => typeof id === 'string' && !!id && id !== 'guest';
  if (shared.has(prefix)) return true;
  if (prefix === 'order') return hasId(key[1]) && hasId(key[2]);
  if (prefix === 'home' && key[1] === 'guest') return true;
  return scoped.has(prefix) && hasId(key[1]);
}
export function offlineQueries<T extends Saved>(queries: T[]) {
  return migrateUgcQueries(
    queries.filter((q) => {
      if (!canKeepOffline(q.queryKey)) return false;
      if (q.queryKey[0] !== 'profile') return true;
      const profile = q.state.data as { id?: unknown } | null;
      return profile?.id === q.queryKey[1];
    }),
  );
}
