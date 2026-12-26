import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { EmailCodeStep } from '@/components/auth/EmailCodeStep';
import { Button } from '@/components/ui/Button';
import { authTarget, finishAuth, useAuthReturn } from '@/lib/auth-navigation';
import { pendingVerification, clearVerification } from '@/lib/email-verification';

export default function VerifyEmailScreen() {
  const { verification } = useLocalSearchParams<{ verification?: string | string[] }>();
  const key = typeof verification === 'string' ? verification : '';
  return <Verification key={key} ticket={key} />;
}

function Verification({ ticket }: { ticket: string }) {
  const returnTo = useAuthReturn();
  const [request] = useState(() => pendingVerification(ticket));
  useEffect(() => { clearVerification(ticket); }, [ticket]);
  const [done, setDone] = useState(false);
  const left = useRef(false);
  const leave = useCallback(() => { if (left.current) return; left.current = true; finishAuth(returnTo); }, [returnTo]);

  useEffect(() => {
    if (!done) return;
    const id = setTimeout(leave, 1600);
    return () => clearTimeout(id);
  }, [done, leave]);

  const login = () => router.replace(authTarget('/sign-in', returnTo));
  const register = () => router.replace(authTarget('/sign-up', returnTo));
  if (!request) {
    return (
      <AuthScreen compact title="Falta tu correo" description="Inicia sesión o crea una cuenta para recibir un código de verificación.">
        <Button title="Iniciar sesión" size="lg" full onPress={login} />
        <Button title="Crear cuenta" variant="secondary" full onPress={register} />
      </AuthScreen>
    );
  }
  if (done) {
    return (
      <AuthScreen compact testID="verify-done" title="Cuenta confirmada"
        description="Ya puedes comprar y seguir tus pedidos. Agrega tu dirección en tu primera compra." onBack={leave}>
        <Button title="Continuar" size="lg" full onPress={leave} />
      </AuthScreen>
    );
  }
  const changeEmail = request.origin === 'login' ? login : register;
  return (
    <AuthScreen compact title="Confirma tu correo" onBack={changeEmail}>
      <EmailCodeStep email={request.email} initial={request} purpose="signup" onVerified={() => setDone(true)} onChangeEmail={changeEmail} />
    </AuthScreen>
  );
}
