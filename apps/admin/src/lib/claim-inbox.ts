import type { Claim, ClaimAudience, ClaimUgcStatus } from '@kora/api';

export const activeClaims: Claim['status'][] = ['open', 'seller_responded', 'escalated'];
export const closedClaims: Claim['status'][] = ['resolved', 'rejected'];

export type ThreadEntry = {
  id: number;
  author_role: string;
  audience?: ClaimAudience;
  hidden?: boolean;
  content_version?: number;
  body: string;
  created_at: string;
};

export function claimLookup(input: string) {
  const term = input.trim().replace(/^#\s*/, '');
  if (!term) return { byOrder: false, term: '', invalid: false };
  const invalid = !/^(?:[\p{L}0-9]+-)?[\p{L}0-9]*$/u.test(term) || term.length > 40;
  const byOrder = term.includes('-') && !/^R-/i.test(term);
  return { byOrder, term: invalid ? '' : term, invalid };
}

type RecordVersion = Pick<
  Claim,
  'id' | 'status' | 'updated_at' | 'store_id' | 'order_id' | 'buyer_id' | 'fulfillment_id'
>;

export function sameClaim(previous: RecordVersion, current: RecordVersion | null) {
  return (
    !!current &&
    previous.id === current.id &&
    previous.status === current.status &&
    previous.updated_at === current.updated_at &&
    previous.store_id === current.store_id &&
    previous.order_id === current.order_id &&
    previous.buyer_id === current.buyer_id &&
    previous.fulfillment_id === current.fulfillment_id
  );
}
export function sameConversation(before: ThreadEntry[], after: ThreadEntry[]) {
  return (
    before.length === after.length &&
    before.every((entry, i) => {
      const now = after[i];
      return (
        !!now &&
        now.id === entry.id &&
        now.content_version === entry.content_version &&
        now.hidden === entry.hidden &&
        now.audience === entry.audience &&
        now.author_role === entry.author_role &&
        now.body === entry.body
      );
    })
  );
}

export function recipientOptions(
  status: Pick<ClaimUgcStatus, 'enabled' | 'blocked' | 'actor_role'> | undefined,
): ClaimAudience[] {
  if (status?.actor_role !== 'admin') return [];
  const both: ClaimAudience[] = status.blocked ? [] : ['participants'];
  return status.enabled ? [...both, 'buyer_admin', 'store_admin'] : both;
}

export function sameDeliveryControls(before: ClaimUgcStatus, after: ClaimUgcStatus) {
  return (
    before.actor_role === after.actor_role &&
    before.enabled === after.enabled &&
    before.blocked === after.blocked &&
    before.own_block === after.own_block
  );
}
