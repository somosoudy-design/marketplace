import { createReviewActions, reviewControlKey } from '@kora/api';
import { randomUUID } from 'expo-crypto';
import type { QueryClient } from '@tanstack/react-query';
import { captureActorApi } from './actor-api';

export const reviewActions = createReviewActions(captureActorApi, randomUUID);

// Reset instead of invalidating. A failed refresh must not leave blocked
// opinions or shop replies in the next product, including an inactive tab.
export function clearReviewVisibility(client: QueryClient, actor: string) {
  void client.resetQueries({
    predicate: ({ queryKey: k }) => (k[0] === 'reviews' || k[0] === 'store') && k[2] === actor,
  });
  void client.resetQueries({ queryKey: reviewControlKey(actor) });
}
