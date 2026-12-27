import { randomUUID } from 'expo-crypto';
import { prepareVerification } from '@/lib/email-verification';
import { LegalLinks } from '@/components/account/LegalLinks';
import { GoogleAccessButton } from '@/components/account/GoogleAccessButton';
import { validatePassword } from '@kora/core';
import { Link, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { useAccessFeedback } from '@/components/auth/useAccessFeedback';
import { Banner } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { authErrorMessage, useAuth } from '@/lib/auth';
import { AuthScreen, authStyles } from '@/components/auth/AuthScreen';
import { ScalePressable } from '@/components/ui/Pressable';
import { authTarget, finishAuth, useAuthReturn } from '@/lib/auth-navigation';

export default function SignUpScreen() {
  const returnTo = useAuthReturn();
  const mounted = useRef(false);
  const submitting = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const { signUp, googleBusy } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, setError, canSend, tone } = useAccessFeedback();
  const [busy, setBusy] = useState(false);
  const nameInput = useRef<TextInput>(null);
  const emailInput = useRef<TextInput>(null);
  const pw = useRef<TextInput>(null);
  const [submitted, setSubmitted] = useState(false);
  const [passwordVisited, setPasswordVisited] = useState(false);
  const nameError = name.trim().length < 2 ? 'Escribe tu nombre.' : null;
  const emailError = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'Escribe un correo válido.';
  const passwordError = validatePassword(password);

  const submit = async () => {
    if (submitting.current || googleBusy) return;
    setSubmitted(true);
    setError(null);
    if (nameError) return nameInput.current?.focus();
    if (emailError) return emailInput.current?.focus();
    if (passwordError) return pw.current?.focus();
    if (!canSend('Crear cuenta')) return;
    submitting.current = true;
    setBusy(true);
    try {
      const r = await signUp(email, password, name);
      if (!mounted.current) return;
      if (r.needsConfirmation) router.replace(authTarget('/verify-email', returnTo, prepareVerification(randomUUID(), email, 'register')));
      else finishAuth(returnTo);
    } catch (e) {
      if (!mounted.current) return;
      setError(authErrorMessage(e));
    } finally {
      submitting.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <AuthScreen title="Crea tu cuenta" feedback={error && tone !== 'danger' ? { message: error, connected: tone === 'brand' } : undefined}
      description={returnTo?.split('?')[0] === '/checkout' ? 'Crea tu cuenta para continuar con tu compra.' : 'Guarda tus favoritos y sigue tus pedidos.'}
      footer={
        <View>
          <View style={authStyles.switchRow}>
            <Text variant="bodySmall" color="textSecondary">¿Ya tienes cuenta?</Text>
            <Link href={authTarget('/sign-in', returnTo)} replace asChild>
              <ScalePressable accessibilityRole="link" disabled={busy || googleBusy} style={authStyles.switchAction}>
                <Text variant="label" color="brand">Inicia sesión</Text>
              </ScalePressable>
            </Link>
          </View>
          <Text variant="caption" color="textSecondary" align="center">
            Al crear tu cuenta aceptas los términos y la política de privacidad. Puedes solicitar la eliminación de tu cuenta.
          </Text>
          <LegalLinks compact />
        </View>
      }>
      <GoogleAccessButton purpose="register" returnTo={returnTo} disabled={busy}>
        {tone === 'danger' && error ? <Banner tone="danger" icon="circle-alert" body={error} /> : null}
        <TextField editable={!busy && !googleBusy} strongOutline ref={nameInput} testID="sign-up-name" label="Nombre y apellido" value={name} onChangeText={value => { setName(value); setError(null); }}
          error={submitted ? nameError : null} autoComplete="name" textContentType="name" returnKeyType="next" onSubmitEditing={() => emailInput.current?.focus()} />
        <TextField editable={!busy && !googleBusy} strongOutline ref={emailInput} testID="sign-up-email" label="Correo electrónico" value={email} onChangeText={value => { setEmail(value); setError(null); }}
          error={submitted ? emailError : null} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          autoComplete="email" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => pw.current?.focus()} />
        <TextField editable={!busy && !googleBusy} strongOutline ref={pw} testID="sign-up-password" label="Contraseña" value={password} onChangeText={value => { setPassword(value); setError(null); }}
          secureToggle autoCorrect={false} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={submit}
          onBlur={() => setPasswordVisited(true)} helper="Usa al menos 8 caracteres, con letras y números."
          error={submitted || (passwordVisited && password) ? passwordError : null} />
        <Button testID="sign-up-submit" title="Crear cuenta" size="lg" full loading={busy} disabled={googleBusy} onPress={submit} />
      </GoogleAccessButton>
    </AuthScreen>
  );
}
