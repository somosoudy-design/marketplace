'use client';

import { useId, useEffect, useRef, useState } from 'react';

/** Never queue a sign-in, password, registration or verification code for replay.
 * The only value kept by the offline state is the visible name of the control. */
export function useAccessAttempt() {
  const active = useRef(false);
  const formId = useId();
  const revealAction = () => requestAnimationFrame(() => {
    // A status row can push the primary action under the PWA navigation.
    // Scroll only as far as needed, without moving focus or opening a keyboard.
    document.getElementById(formId)?.querySelector<HTMLElement>(':scope > .button')?.scrollIntoView({
      block: 'nearest',
      behavior: 'instant',
    });
  });
  const [blocked, setBlocked] = useState('');
  const [back, setBack] = useState(false);
  useEffect(() => {
    if (!blocked) return;
    const sync = () => setBack(navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, [blocked]);
  function run(label: string, send: () => void) {
    if (active.current) return;
    if (navigator.onLine === false) {
      setBack(false);
      setBlocked(label);
      revealAction();
      return;
    }
    active.current = true;
    setBlocked('');
    send();
  }
  return {
    formId,
    run,
    notice: blocked
      ? back
        ? 'Volvió la conexión. Pulsa «' + blocked + '» para continuar.'
        : 'Sin conexión. Cuando vuelva, pulsa «' + blocked + '».'
      : '',
    options: {
      networkMode: 'always' as const,
      retry: false,
      gcTime: 0,
      onSettled(_result: unknown, error: Error | null) {
        active.current = false;
        if (error) revealAction();
      },
    },
  };
}

/** The email button stays interactive if the provider is slow or unavailable. */
export async function checkGoogleAccess(
  signal: AbortSignal,
  read: (signal: AbortSignal) => Promise<boolean>,
) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) cancel();
  else signal.addEventListener('abort', cancel, { once: true });
  const timeout = window.setTimeout(cancel, 4500);
  try {
    return await read(controller.signal);
  } finally {
    signal.removeEventListener('abort', cancel);
    window.clearTimeout(timeout);
  }
}
