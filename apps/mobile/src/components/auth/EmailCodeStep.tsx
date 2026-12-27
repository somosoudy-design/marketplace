import { OTP_RESEND_SECONDS, OTP_VALID_MINUTES, authErrorKind, authErrorMessage } from '@kora/core';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { codeRequested, type CodeRequest } from '@/lib/email-verification';
import { validEmailCode } from '@/lib/email-code';
import { Button } from '@/components/ui/Button';
import { useAccessFeedback } from '@/components/auth/useAccessFeedback';
import { CodeInput } from '@/components/ui/CodeInput';
import { Banner } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useAuth, type EmailCodePurpose } from '@/lib/auth';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

interface Props {
  email: string;
  purpose: EmailCodePurpose;
  initial?: CodeRequest;
  onVerified: (actor: string) => void;
  onChangeEmail: () => void;
}

// The code Supabase Auth emails, checked against Supabase itself: the account (or the password
// change) is only confirmed when the server accepts the code.
export function EmailCodeStep({ email, purpose, initial, onVerified, onChangeEmail }: Props) {
  const { colors } = useTheme();
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const { sendEmailCode, verifyEmailCode } = useAuth();
  const [first] = useState(() => initial ?? codeRequested());
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const { error, setError, canSend, tone } = useAccessFeedback(first.error ?? null);
  const [notice, setNotice] = useState<string | null>(first.notice ?? null);
  const [errorKey, setErrorKey] = useState(0);
  const [sentAt, setSentAt] = useState(first.sentAt);
  // a clock rather than a countdown of ticks: timers stop while the buyer reads the email in another app
  const [now, setNow] = useState(() => Date.now());
  const [resendAt, setResendAt] = useState(first.resendAt);
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const counting = wait > 0;
  const allowResendIn = (seconds: number) => {
    const t = Date.now();
    setNow(t);
    setResendAt(t + seconds * 1000);
  };
  const input = useRef<TextInput>(null);
  const inFlight = useRef(false);

  const verify = async (value = code) => {
    if (!validEmailCode(value) || inFlight.current) return;
    if (!canSend(purpose === 'signup' ? 'Confirmar cuenta' : 'Continuar')) {
      setNotice(null);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const actor = await verifyEmailCode(email, value, purpose);
      if (!mounted.current) return;
      haptics.success();
      onVerified(actor);
    } catch (e) {
      if (!mounted.current) return;
      haptics.warning();
      const expired = authErrorKind(e).kind === 'invalid_code' && sentAt > 0 && Date.now() - sentAt > OTP_VALID_MINUTES * 60_000;
      setError(expired ? 'Este código ya venció. Pide uno nuevo.' : authErrorMessage(e));
      setErrorKey((n) => n + 1);
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  const resend = async () => {
    if (inFlight.current || Date.now() < resendAt) return;
    if (!canSend('Reenviar código')) {
      setNotice(null);
      return;
    }
    inFlight.current = true;
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      await sendEmailCode(email, purpose);
      if (!mounted.current) return;
      setSentAt(Date.now());
      allowResendIn(OTP_RESEND_SECONDS);
      setCode('');
      setNotice('Te enviamos un código nuevo. Usa el más reciente.');
      setErrorKey(0);
    } catch (e) {
      if (!mounted.current) return;
      const k = authErrorKind(e);
      if (k.kind === 'resend_too_soon') {
        allowResendIn(k.seconds ?? OTP_RESEND_SECONDS);
      }
      setError(authErrorMessage(e));
    } finally {
      inFlight.current = false;
      if (mounted.current) {
        setSending(false);
        requestAnimationFrame(() => input.current?.focus());
      }
    }
  };

  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [counting]);

  return (
    <View style={{ gap: 14 }}>
      <Text color="textSecondary">
        {sentAt > 0 ? 'Escribe el código que enviamos a ' : 'Escribe el código más reciente de '}
        <Text variant="subtitle" selectable>{email}</Text>
      </Text>
      {notice ? <Banner tone="brand" icon="mail-check" body={notice} /> : null}
      <View style={{ gap: 10 }}>
        <CodeInput ref={input} testID="code-input" value={code} onChange={value => { setCode(value); setError(null); }} onComplete={verify}
          onInvalidPaste={() => { setNotice(null); setError('Pega solo los 6 a 8 dígitos del código.'); }}
          errorKey={errorKey} disabled={busy || sending} autoFocus />
        <View style={{ minHeight: 18, alignItems: 'center' }}>
          {error ? (
            <Text testID="code-error" variant="bodySmall" color={tone === 'danger' ? 'danger' : 'textSecondary'} align="center" accessibilityLiveRegion="polite">{error}</Text>
          ) : (
            <Text variant="caption" color="textMuted" align="center">El código vence en {OTP_VALID_MINUTES} minutos.</Text>
          )}
        </View>
      </View>
      <Button testID="code-submit" title={busy ? 'Verificando…' : purpose === 'signup' ? 'Confirmar cuenta' : 'Continuar'} size="lg" full loading={busy} disabled={sending || !validEmailCode(code)} onPress={() => verify()} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 6, minHeight: 44 }}>
        <Text color="textSecondary">¿No te llegó?</Text>
        {sending ? (
          <ActivityIndicator size="small" color={colors.brand} />
        ) : wait > 0 ? (
          <Text testID="code-resend-wait" color="textMuted" tabular>Reenviar en {clock(wait)}</Text>
        ) : (
          <Pressable testID="code-resend" accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }} disabled={busy} onPress={() => resend()}>
            <Text variant="label" color="brand">Reenviar código</Text>
          </Pressable>
        )}
      </View>
      <Text variant="caption" color="textMuted" align="center">
        Revisa también las carpetas de spam y promociones.
      </Text>
      <Button testID="code-change-email" variant="ghost" title="Cambiar correo" disabled={busy || sending} onPress={onChangeEmail} />
    </View>
  );
}
