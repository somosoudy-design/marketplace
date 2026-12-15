'use client';

import { useLinkStatus } from 'next/link';

// The link owns this signal. A completed, cancelled or superseded navigation
// clears it without a timeout or an extra request.
export function LinkProgress() {
  const { pending } = useLinkStatus();
  return pending ? <span className="link-progress" aria-hidden="true" /> : null;
}
