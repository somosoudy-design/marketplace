import { router } from 'expo-router';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { Button } from '@/components/ui/Button';
import { authTarget, useAuthReturn } from '@/lib/auth-navigation';

// A legacy email link cannot sign in or change a password. Only an explicitly entered code can.
export default function AuthCallbackScreen() {
  const returnTo = useAuthReturn();
  return (
    <AuthScreen compact testID="confirm-invalid" title="Confirma tu correo con un código" description="Inicia sesión. Si falta confirmar tu cuenta, te enviaremos un código.">
      <Button title="Iniciar sesión" size="lg" full onPress={() => router.replace(authTarget('/sign-in', returnTo))} />
    </AuthScreen>
  );
}
