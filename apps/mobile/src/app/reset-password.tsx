import { router } from 'expo-router';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { Button } from '@/components/ui/Button';
import { authTarget, useAuthReturn } from '@/lib/auth-navigation';

// A legacy email link cannot sign in or change a password. Only an explicitly entered code can.
export default function ResetPasswordScreen() {
  const returnTo = useAuthReturn();
  return (
    <AuthScreen compact testID="reset-link-invalid" title="Cambia tu contraseña" description="Pide un código a tu correo y escríbelo en la app para crear tu contraseña nueva.">
      <Button title="Pedir un código" size="lg" full onPress={() => router.replace(authTarget('/forgot-password', returnTo))} />
    </AuthScreen>
  );
}
