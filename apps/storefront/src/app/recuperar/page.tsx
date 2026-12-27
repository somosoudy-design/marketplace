'use client';
import { useAccessAttempt } from '@/lib/access-attempt';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AccessHeading, AccessPassword, BuyerAccess } from '@/components/buyer-access';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { validatePassword, toAppError } from '@kora/core';
import { emailWebCallbackUrl, googleRecoveryMessage } from '@kora/api';
import { env } from '@/lib/env';
import { browser } from '@/lib/browser';
import { useAccount } from '@/lib/providers';
import { VerifyCode } from '@/components/verify-code';
import { authHref, callbackPath, safeReturnPath } from '@/lib/auth-return';
import { captureBuyerApi, updateBuyerPassword } from '@/lib/actor-api';
type RecoveryInput = { generation: number; back: string } & ({ mode: 'change'; actorId: string; password: string } | { mode: 'request'; email: string });
function RecoveryForm() {
  const params = useSearchParams();
  const router = useRouter();
  const change = params.get('cambiar') === '1';
  const back = safeReturnPath(params.get('volver'));
  const { session, ready } = useAccount();
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState('');
  const alive = useRef(false), generation = useRef(0);
  useEffect(() => { alive.current = true; generation.current += 1; return () => { alive.current = false; }; }, []);
  const attempt = useAccessAttempt();
  const action = useMutation({
    ...attempt.options,
    mutationFn: async (input: RecoveryInput) => {
      const current = () => alive.current && generation.current === input.generation;
      if (!current()) throw new Error('La recuperación se canceló.');
      if (input.mode === 'change') {
        if (!input.actorId) throw new Error('Verifica el código que enviamos a tu correo.');
        const invalid = validatePassword(input.password);
        if (invalid) throw Object.assign(new Error(invalid), { name: 'ValidationError' });
        await updateBuyerPassword(input.actorId, input.password, current);
      } else {
        const { error } = await browser().runtime.primary(() => browser().client.auth.resetPasswordForEmail(input.email, {
          redirectTo: emailWebCallbackUrl(env.url, window.location.origin, callbackPath(input.back, true)),
        }));
        if (error) throw error;
      }
    },
    onSuccess: (_result, input) => { if (alive.current && generation.current === input.generation) setPassword(''); },
  });
  const recoveredActor = change && action.isSuccess ? session?.user.id : undefined;
  const recoveryStatus = useQuery({
    queryKey: ['google-link-recovery', recoveredActor],
    enabled: !!recoveredActor,
    queryFn: async () => {
      const account = await captureBuyerApi(recoveredActor!);
      const status = await account.api.account.googleRecoveryStatus();
      await account.assertCurrent();
      return status;
    },
    retry: false,
  });
  const googleNotice = recoveredActor ? googleRecoveryMessage(recoveryStatus.data) : null;
  if (!ready)
    return (
      <section className="state" role="status">
        Cargando…
      </section>
    );
  if (change && !session) return (
    <BuyerAccess>
      <div className="buyer-access-form">
        <AccessHeading title="Verifica tu correo">
          Para cambiar tu contraseña, solicita un código y confírmalo en este dispositivo.
        </AccessHeading>
        <Link prefetch={false} className="button" href={authHref('/recuperar', back)}>Solicitar código</Link>
        <Link prefetch={false} className="text-link access-return" href={authHref('/cuenta', back)}>Volver a iniciar sesión</Link>
      </div>
    </BuyerAccess>
  );
  return (
    <BuyerAccess>
      {action.isSuccess && !change ? (
        <VerifyCode
          email={email.trim()}
          type="recovery"
          onDone={() => {
            action.reset();
            router.replace(`/recuperar?cambiar=1&volver=${encodeURIComponent(back)}`);
          }}
          resend={async () => {
            if (!alive.current) throw new Error('El reenvío se canceló.');
            const { error } = await browser().runtime.primary(() => browser().client.auth.resetPasswordForEmail(email.trim(), { redirectTo: emailWebCallbackUrl(env.url, window.location.origin, callbackPath(back, true)) }));
            if (error) throw error;
          }}
        />
      ) : action.isSuccess ? (
        <section className="state">
          <h1>Contraseña actualizada</h1>
          <p>Ya puedes seguir comprando.</p>
          {googleNotice && <p role="status">{googleNotice}</p>}
          <Link prefetch={false} className="button" href={back}>
            {back === '/cuenta' ? 'Volver a mi cuenta' : 'Continuar'}
          </Link>
        </section>
      ) : (
        <form id={attempt.formId} method="post"
          className="buyer-access-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (action.isPending || (change && !session)) return;
            attempt.run(change ? 'Guardar contraseña' : 'Enviar código', () => action.mutate(change
              ? { mode: 'change', actorId: session?.user.id ?? '', password, back, generation: generation.current }
              : { mode: 'request', email: email.trim(), back, generation: generation.current }));
          }}
        >
          <AccessHeading title={change ? 'Nueva contraseña' : 'Recuperar acceso'}>
            {change ? 'Elige una contraseña para tu cuenta.' : 'Te enviaremos un código al correo con el que te registraste.'}
          </AccessHeading>
          {change ? (
            <AccessPassword creating value={password} onChange={setPassword} disabled={action.isPending || !session} />
          ) : (
            <label className="access-field">
              Correo electrónico
              <input
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={email}
                disabled={action.isPending}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          )}
          {attempt.notice && <p className="access-notice" role="status">{attempt.notice}</p>}
          {!attempt.notice && action.isError && (
            <p role="alert" className="error">
              {action.error.name === 'ValidationError' ? action.error.message : toAppError(action.error).message}
            </p>
          )}
          <button className="button access-submit" disabled={action.isPending || (change && !session)}>
            {action.isPending ? 'Procesando…' : change ? 'Guardar contraseña' : 'Enviar código'}
          </button>
          <Link prefetch={false} className="text-link access-return" href={authHref(change ? '/recuperar' : '/cuenta', back)}>
            {change ? 'Solicitar otro código' : 'Volver a iniciar sesión'}
          </Link>
        </form>
      )}
    </BuyerAccess>
  );
}
function Recovery() {
  const params = useSearchParams();
  const { session } = useAccount();
  // Keep OTP mounted when it accepts a session; reset only the protected password form on account change.
  const key = params.get('cambiar') === '1' ? 'password:' + (session?.user.id ?? 'guest') : 'request';
  return <RecoveryForm key={key} />;
}
export default function Page() {
  return (
    <Suspense>
      <Recovery />
    </Suspense>
  );
}
