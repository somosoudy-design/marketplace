'use client';
import { checkGoogleAccess } from '@/lib/access-attempt';

import { Mail, ChevronDown } from 'lucide-react';
import { type ReactNode, useId, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { googleProviderEnabled } from '@kora/api';
import { browser } from '@/lib/browser';
import { env } from '@/lib/env';
import { useAccount } from '@/lib/providers';

interface Props {
  children: ReactNode;
  purpose: 'login' | 'register';
  returnTo: string;
  disabled?: boolean;
  onBusyChange(busy: boolean): void;
}

const noConnection = 'Necesitas conexión para abrir Google.';

export function GoogleAccessButton({ purpose, returnTo, disabled, onBusyChange, children }: Props) {
  const { ready, session } = useAccount();
  const emailId = useId();
  const [emailOpen, setEmailOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const mounted = useRef(false);
  const eligible = ready && !session && typeof window !== 'undefined' && browser().runtime.enabled;
  const availability = useQuery({
    queryKey: ['google-access', env.url],
    enabled: eligible,
    queryFn: ({ signal }) => checkGoogleAccess(signal, (request) => googleProviderEnabled(env.url, env.anon, request)),
    staleTime: 60_000,
    retry: false,
  });
  useEffect(() => {
    mounted.current = true;
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted && inFlight.current) {
        browser().runtime.google.cancel();
        inFlight.current = false;
        setBusy(false);
        onBusyChange(false);
      }
    };
    const backOnline = () => setError(value => value === noConnection ? '' : value);
    window.addEventListener('pageshow', restore);
    window.addEventListener('online', backOnline);
    return () => {
      mounted.current = false;
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('online', backOnline);
    };
  }, [onBusyChange]);
  // Reserve the provider row while availability resolves so the email form stays still.
  const checking = !ready || (eligible && availability.isLoading);
  const hasGoogle = checking || (eligible && !!availability.data);
  const expanded = !hasGoogle || emailOpen;
  const failed = eligible && !availability.data && (availability.isError || availability.fetchStatus === 'paused');

  async function start() {
    if (checking || !eligible || !availability.data || inFlight.current || disabled) return;
    if (navigator.onLine === false) {
      setError(noConnection);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    onBusyChange(true);
    setError('');
    try {
      const attempt = await browser().runtime.google.begin(purpose, returnTo);
      if (mounted.current) window.location.assign(attempt.url);
      else browser().runtime.google.cancel();
    } catch {
      if (!mounted.current) return;
      inFlight.current = false;
      setBusy(false);
      onBusyChange(false);
      setEmailOpen(true);
      setError('No pudimos abrir Google. Inténtalo de nuevo o continúa con tu correo.');
    }
  }
  return (
    <div className="access-methods">
      {hasGoogle && <div className="google-access">
        <button type="button" className="button secondary" data-testid={checking ? undefined : "google-access"}
          disabled={checking || disabled || busy} aria-busy={checking || busy} onClick={start}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"/>
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9L31 34a12.3 12.3 0 0 1-18.3-6.5H5.9v5.3A20.4 20.4 0 0 0 24 44z"/>
            <path fill="#FBBC05" d="M12.7 27.5a12 12 0 0 1 0-7.2V15H5.9a20 20 0 0 0 0 17.8l6.8-5.3z"/>
            <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8A19.5 19.5 0 0 0 24 4 20.4 20.4 0 0 0 5.9 15l6.8 5.3A12.1 12.1 0 0 1 24 11.8z"/>
          </svg>
          {checking ? 'Comprobando Google…' : busy ? 'Abriendo Google…' : 'Continuar con Google'}
        </button>
        {error && <p className="error" role="alert">{error}</p>}
      </div>}
      {failed && <p className="provider-notice" role="status">
        <span>{availability.fetchStatus === 'paused' ? 'Sin conexión a Google.' : 'Google no está disponible.'}</span>
        <button type="button" className="text-button" disabled={disabled || availability.fetchStatus !== 'idle'}
          onClick={() => void availability.refetch()}>Reintentar</button>
      </p>}
      {hasGoogle && <button type="button" className="email-option" aria-expanded={expanded}
        aria-controls={emailId} disabled={busy || disabled} onClick={() => {
          setEmailOpen(!emailOpen);
          setError('');
          if (!emailOpen) requestAnimationFrame(() => {
            document.getElementById(emailId)?.querySelector('input')?.focus();
          });
        }}>
        <Mail size={19} aria-hidden="true" /> Continuar con correo <ChevronDown size={17} aria-hidden="true" />
      </button>}
      <div id={emailId} hidden={!expanded} onFocus={() => setEmailOpen(true)}>{children}</div>
    </div>
  );
}
