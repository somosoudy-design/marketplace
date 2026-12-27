import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { googleRecoveryMessage } from '@kora/api';
import { captureActorApi } from '@/lib/actor-api';
import { TextInput } from 'react-native';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { EmailCodeStep } from '@/components/auth/EmailCodeStep';
import { NewPasswordForm } from '@/components/auth/NewPasswordForm';
import { Button } from '@/components/ui/Button';
import { useAccessFeedback } from '@/components/auth/useAccessFeedback';
import { Banner } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { authErrorMessage, useAuth } from '@/lib/auth';
import { authTarget, finishAuth, useAuthReturn } from '@/lib/auth-navigation';

type Step = 'email' | 'code' | 'password' | 'done';

// Password recovery inside the app: email -> verification code -> new password. The code signs the user in for
// this one change; nothing is saved until Supabase accepts it.
export default function ForgotPasswordScreen() {
  const returnTo = useAuthReturn();
  const { sendEmailCode, user } = useAuth();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const { error, setError, canSend, tone } = useAccessFeedback();
  const [busy, setBusy] = useState(false);

  const [verified, setVerified] = useState<string>();
  const sending = useRef(false);
  const input = useRef<TextInput>(null);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const actor = step === 'done' && verified === user?.id ? verified : undefined;
  const recoveryStatus = useQuery({
    queryKey: ['google-link-recovery', actor], enabled: !!actor, retry: false,
    queryFn: async () => {
      const account = await captureActorApi(actor!);
      const status = await account.api.account.googleRecoveryStatus();
      await account.assertCurrent();
      return status;
    },
  });
  const googleNotice = actor ? googleRecoveryMessage(recoveryStatus.data) : null;

  const send = async () => {
    if (sending.current || step !== 'email') return;
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Escribe un correo válido.');
      input.current?.focus();
      return;
    }
    if (!canSend('Enviar código')) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      await sendEmailCode(address, 'recovery');
      if (mounted.current) { setEmail(address); setStep('code'); }
    } catch (e) {
      if (mounted.current) setError(authErrorMessage(e));
    } finally {
      sending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  const login = () => router.dismissTo(authTarget('/sign-in', returnTo));
  const changeEmail = () => { setVerified(undefined); setStep('email'); };
  if (step === 'email') return (
    <AuthScreen compact title="Recupera tu acceso" feedback={error && tone !== 'danger' ? { message: error, connected: tone === 'brand' } : undefined} description="Te enviaremos un código para crear una contraseña nueva." onBack={login}>
      {tone === 'danger' && error ? <Banner tone="danger" icon="circle-alert" body={error} /> : null}
      <TextField ref={input} strongOutline testID="forgot-email" label="Correo electrónico" value={email} editable={!busy}
        onChangeText={value => { setEmail(value); setError(null); }} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
        autoComplete="email" textContentType="emailAddress" returnKeyType="send" onSubmitEditing={send} />
      <Button testID="forgot-submit" title="Enviar código" size="lg" full loading={busy} disabled={!email.trim()} onPress={send} />
      <Button title="Volver a iniciar sesión" variant="ghost" disabled={busy} onPress={login} />
    </AuthScreen>
  );
  if (step === 'code') return (
    <AuthScreen compact title="Revisa tu correo" onBack={changeEmail}>
      <EmailCodeStep email={email} purpose="recovery" onVerified={id => { setVerified(id); setStep('password'); }} onChangeEmail={changeEmail} />
    </AuthScreen>
  );
  if (!verified || verified !== user?.id) return (
    <AuthScreen compact title="Verifica tu acceso" description="La sesión cambió. Pide un código para la cuenta que quieres recuperar." onBack={login}>
      <Button title="Pedir otro código" full onPress={changeEmail} />
    </AuthScreen>
  );
  if (step === 'password') return (
    <AuthScreen compact title="Crea tu contraseña nueva" description="La anterior dejará de funcionar cuando guardes esta.">
      <NewPasswordForm onDone={() => setStep('done')} />
    </AuthScreen>
  );
  return (
    <AuthScreen testID="reset-done" compact title="Contraseña actualizada"
      description="Ya entraste a tu cuenta. Usa tu contraseña nueva la próxima vez que inicies sesión." onBack={() => finishAuth(returnTo)}>
      {googleNotice && <Text accessibilityLiveRegion="polite" color="textSecondary">{googleNotice}</Text>}
      <Button title="Continuar" size="lg" full onPress={() => finishAuth(returnTo)} />
    </AuthScreen>
  );
}
