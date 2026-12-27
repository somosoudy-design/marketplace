'use client';
import { useAccessAttempt } from '@/lib/access-attempt';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { toAppError } from '@kora/core';
import { browser } from '@/lib/browser';
import { authHref } from '@/lib/auth-return';
import { configured } from '@/lib/env';
import { AccessHeading, AccessPassword, BuyerAccess, GuestReturn, accessContext } from './buyer-access';
import { GoogleAccessButton } from './google-access-button';

type LoginProps = { back: string; title?: string; localExit?: boolean; onSignedIn?: () => void };

/** A protected page already has its own destination and session boundary.
 * Only the separate account screen navigates after a successful email login. */
export function BuyerLogin({ back, title, localExit, onSignedIn }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const attempt = useAccessAttempt();
  const login = useMutation({
    ...attempt.options,
    mutationFn: async () => {
      if (!alive.current) throw new Error('El inicio de sesión se canceló.');
      const { error } = await browser().runtime.primary(() => browser().client.auth.signInWithPassword({ email: email.trim(), password }));
      if (error) throw error;
    },
    onSuccess: () => {
      if (alive.current) setPassword('');
      onSignedIn?.();
    },
  });

  if (!configured)
    return (
      <section className="state">
        <h1>Conexión pendiente</h1>
        <p>El acceso a tu cuenta no está disponible en este momento. Vuelve a intentarlo más tarde.</p>
      </section>
    );
  const context = accessContext(back);
  const error = login.isError
    ? /invalid login credentials/i.test(login.error.message)
      ? 'Correo o contraseña incorrectos.'
      : /email not confirmed/i.test(login.error.message)
        ? 'Confirma tu correo para continuar.'
        : toAppError(login.error).message
    : '';
  return (
    <BuyerAccess>
      <AccessHeading title={title ?? context.title}>
        {localExit ? (
          <span role="alert" className="account-local-exit">
            <strong>Sesión cerrada en este dispositivo</strong>
            No pudimos confirmar el cierre en otros dispositivos.
          </span>
        ) : context.login}
      </AccessHeading>
      <GoogleAccessButton purpose="login" returnTo={back} disabled={login.isPending} onBusyChange={setGoogleBusy}>
        <form id={attempt.formId} method="post" className="buyer-access-form" onSubmit={(event) => {
          event.preventDefault();
          if (!login.isPending && !googleBusy) attempt.run('Ingresar', () => login.mutate());
        }}>
          <label className="access-field">
            Correo electrónico
            <input type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={email}
              disabled={login.isPending || googleBusy} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <AccessPassword value={password} onChange={setPassword} disabled={login.isPending || googleBusy}
            recovery={<Link prefetch={false} href={authHref('/recuperar', back)}>¿Olvidaste tu contraseña?</Link>} />
          {attempt.notice && <p className="access-notice" role="status">{attempt.notice}</p>}
          {!attempt.notice && error && <p className="error" role="alert">{error}</p>}
          <button className="button access-submit" aria-busy={login.isPending} disabled={login.isPending || googleBusy}>
            {login.isPending ? 'Ingresando…' : 'Ingresar'} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
      </GoogleAccessButton>
      <p className="access-switch">¿Aún no tienes cuenta? <Link prefetch={false} href={authHref('/registro', back)}>Crear una cuenta</Link></p>
      <GuestReturn back={back} />
    </BuyerAccess>
  );
}
