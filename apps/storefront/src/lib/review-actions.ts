'use client';
import { createReviewActions, reviewControlKey } from '@kora/api';
import type { QueryClient } from '@tanstack/react-query';
import { captureBuyerApi } from './actor-api';

export const reviewActions = createReviewActions(captureBuyerApi, () => crypto.randomUUID());

const channel = 'mayami-review-visibility';

function clearReviews(client: QueryClient, actor: string) {
  // Drop the old content, including inactive products, before trying to refetch.
  void client.resetQueries({ predicate: ({ queryKey: k }) => k[0] === 'product-reviews' && k[2] === actor });
  void client.resetQueries({ queryKey: reviewControlKey(actor) });
}

export function reviewVisibilityChanged(client: QueryClient, actor: string) {
  clearReviews(client, actor);
  try {
    const signal = new BroadcastChannel(channel);
    signal.postMessage('refresh');
    signal.close();
  } catch {
    /* Refetch on focus is also enabled in browsers without channels. */
  }
}

export function listenToVisibility(client: QueryClient, actor: string) {
  try {
    const signal = new BroadcastChannel(channel);
    signal.onmessage = (event) => {
      if (event.data === 'refresh') clearReviews(client, actor);
    };
    return () => signal.close();
  } catch {
    return undefined;
  }
}
