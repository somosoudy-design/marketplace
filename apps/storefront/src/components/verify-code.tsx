'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useAccessAttempt } from '@/lib/access-attempt';
import { useMutation } from '@tanstack/react-query';
import { browser } from '@/lib/browser';
function verificationMessage(error: Error) {
  const reason = (error as { code?: string }).code;
  if (reason === 'otp_expired' || /(?:invalid|expired).*(?:token|otp)|(?:token|otp).*(?:expired|invalid)/i.test(error.message))
    return 'El código no es válido o venció. Revísalo o solicita otro.';
  if (reason === 'over_request_rate_limit' || reason === 'over_email_send_rate_limit')
    return 'Espera un momento antes de volver a intentarlo.';
  return 'No pudimos comprobar el código. Revisa tu conexión e inténtalo de nuevo.';
}

export function VerifyCode({
  email,
  type,
  onDone,
  resend,
}: {
  email: string;
  type: 'signup' | 'recovery';
  onDone: () => void;
  resend: () => Promise<void>;
}) {
  const [code, setCode] = useState(''),
    [cooldown, setCooldown] = useState(30);
  const alive = useRef(false), generation = useRef(0);
  const attempt = useAccessAttempt();
  const inputRef = useRef<HTMLInputElement>(null);
  const feedbackId = useId();
  const [pasteError, setPasteError] = useState(false);
  const [resendAt, setResendAt] = useState(() => Date.now() + 30_000);
  useEffect(() => { alive.current = true; generation.current += 1; return () => { alive.current = false; }; }, [email, type]);
  useEffect(() => {
    function update() {
      const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setCooldown(remaining);
      if (!remaining) window.clearInterval(timer);
    }
    const timer = window.setInterval(update, 1000);
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [resendAt]);
  const verify = useMutation({
    ...attempt.options,
    mutationFn: async (input: { email: string; token: string; type: 'signup' | 'recovery'; generation: number }) => {
      if (!alive.current || generation.current !== input.generation) throw new Error('La verificación se canceló.');
      const { error, data } = await browser().runtime.primary(() => browser().client.auth.verifyOtp({ email: input.email, token: input.token, type: input.type }));
      if (error) throw error;
      if (!data.session?.user.id) throw new Error('No pudimos confirmar tu acceso.');
    },
    onSuccess: (_result, input) => { if (alive.current && generation.current === input.generation) onDone(); },
  });
  const again = useMutation({
    ...attempt.options,
    mutationFn: (version: number) => {
      if (!alive.current || generation.current !== version) throw new Error('El reenvío se canceló.');
      return resend();
    },
    onSuccess: (_result, version) => {
      if (!alive.current || generation.current !== version) return;
      verify.reset();
      setCode('');
      setPasteError(false);
      setCooldown(30);
      setResendAt(Date.now() + 30_000);
      requestAnimationFrame(() => inputRef.current?.focus());
    },
  });
  const busy = verify.isPending || again.isPending;
  const valid = /^[0-9]{6,8}$/.test(code) && !pasteError;
  function edit(next: string) {
    if (busy) return;
    setPasteError(false);
    setCode(next);
    verify.reset();
    again.reset();
  }
  const issue = pasteError ? 'Pega solo los 6 a 8 dígitos del código.'
    : verify.isError ? verificationMessage(verify.error)
    : again.isError ? 'No pudimos reenviar el código. Espera un momento e intenta de nuevo.' : '';
  const notice = pasteError ? '' : attempt.notice || (again.isSuccess ? 'Te enviamos otro código. Revisa tu correo.' : '');
  return (
    <form id={attempt.formId} method="post"
      className="buyer-access-form access-verification"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || !valid) return;
        attempt.run('Verificar código', () => {
          again.reset();
          verify.mutate({ email, token: code, type, generation: generation.current });
        });
      }}
    >
      <div className="buyer-access-heading">
        <h1>Revisa tu correo</h1>
        {type === 'signup' ? (
          <p>Enviamos un código a <strong>{email}</strong>. Escríbelo para confirmar tu cuenta.</p>
        ) : (
          <p>Escribe el código que enviamos a <strong>{email}</strong>. Si no llega, revisa el correo no deseado.</p>
        )}
      </div>
      <label className="access-field">
        Código de verificación
        <input
          ref={inputRef}
          aria-invalid={pasteError || (verify.isError && !attempt.notice && (verify.error as { code?: string }).code === 'otp_expired') || undefined}
          aria-describedby={issue || notice ? feedbackId : undefined}
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6,8}"
          maxLength={8}
          required
          value={code}
          disabled={busy}
          onChange={(event) => edit(event.target.value.replace(/\D/g, ''))}
          onPaste={(event) => {
            const value = event.clipboardData.getData('text');
            if (!value) return;
            const digits = value.replace(/[\s–—-]/g, '');
            if (/^[0-9]{1,5}$/.test(value)) return;
            event.preventDefault();
            if (/^[0-9]{6,8}$/.test(digits)) edit(digits);
            else setPasteError(true);
          }}
        />
      </label>
      {notice ? <p id={feedbackId} role="status" className="access-notice">{notice}</p>
        : issue ? <p id={feedbackId} role="alert" className="error">{issue}</p> : null}
      <button className="button" disabled={busy || !valid}>
        {verify.isPending ? 'Verificando…' : 'Verificar código'}
      </button>
      {type === 'signup' && <small>Si el correo tarda, revisa la carpeta de correo no deseado.</small>}
      <button
        className="text-button"
        type="button"
        disabled={cooldown > 0 || busy}
        onClick={() => {
          if (busy || cooldown > 0) return;
          attempt.run('Reenviar código', () => {
            verify.reset();
            setPasteError(false);
            again.mutate(generation.current);
          });
        }}
      >
        {again.isPending ? 'Reenviando…' : cooldown > 0 ? `Reenviar código en ${cooldown} s` : 'Reenviar código'}
      </button>
    </form>
  );
}
