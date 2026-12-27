import { googleProviderEnabled } from '@kora/api';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { isConnected } from '@/lib/query';
import { ScalePressable } from '@/components/ui/Pressable';
import { Icon } from '@/components/ui/Icon';
import { Text as AppText } from '@/components/ui/Text';
import { useTheme } from '@/theme';
import { Banner } from '@/components/ui/States';
import { useAuth } from '@/lib/auth';
import { finishAuth } from '@/lib/auth-navigation';
import { env, isConfigured } from '@/lib/env';

export function GoogleAccessButton({ purpose, returnTo, disabled, children }: {
  purpose: 'login' | 'register'; returnTo?: string; disabled: boolean; children: ReactNode;
}) {
  const auth = useAuth();
  const { colors } = useTheme();
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const pending = useRef(false);
  const cancel = useRef(auth.cancelGoogle);
  useEffect(() => { cancel.current = auth.cancelGoogle; }, [auth.cancelGoogle]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (pending.current) cancel.current();
    };
  }, []);
  const provider = useQuery({
    queryKey: ['google-auth-provider', env.supabaseUrl],
    queryFn: async ({ signal }) => {
      const controller = new AbortController();
      const stop = () => controller.abort();
      if (signal.aborted) stop();
      signal.addEventListener('abort', stop);
      const timer = setTimeout(stop, 4500);
      try {
        return await googleProviderEnabled(env.supabaseUrl, env.supabaseAnonKey, controller.signal);
      } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', stop);
      }
    },
    enabled: isConfigured && auth.googleEnabled && !auth.user,
    staleTime: 60_000, retry: false,
  });
  const enabled = isConfigured && auth.googleEnabled && !auth.user;
  const google = enabled && provider.data === true;
  const checking = enabled && provider.isPending && provider.isFetching;
  const [emailOpen, setEmailOpen] = useState(false);
  const fallback = !google && !checking;
  // Preserve a form opened during an outage even after a successful refetch.
  if (fallback && !emailOpen) setEmailOpen(true);
  const blocked = disabled || !auth.ready || !!auth.user || auth.googleBusy;
  const start = async () => {
    if (blocked || pending.current) return;
    if (!isConnected()) {
      setEmailOpen(true);
      setError('Conéctate para continuar con Google.');
      return;
    }
    pending.current = true;
    setError('');
    try {
      const result = await auth.signInWithGoogle(purpose, returnTo ?? '/account');
      if (!mounted.current) return;
      if (result.status === 'accepted') {
        if (await auth.claimGoogleNavigation(result, () => mounted.current)) {
          pending.current = false;
          finishAuth(result.returnTo);
        }
      } else if (result.status === 'uncertain') {
        setError('No pudimos confirmar el acceso. Revisa tu cuenta antes de repetirlo.');
      } else if (result.status !== 'cancelled') {
        setError('No pudimos continuar con Google. Si ya usabas contraseña, puedes recuperarla con tu correo.');
      }
    } catch {
      if (mounted.current) setError('No pudimos continuar con Google. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      pending.current = false;
    }
  };
  return <>
    {error ? <Banner tone="danger" body={error} /> : null}
    {google ? (
      <ScalePressable testID="google-access" accessibilityRole="button" accessibilityLabel="Continuar con Google"
        accessibilityState={{ disabled: blocked, busy: auth.googleBusy }} disabled={blocked} onPress={start}
        style={({ pressed }) => [styles.button, styles.google, (blocked || pressed) && styles.dimmed]}>
        {auth.googleBusy ? <ActivityIndicator size="small" color="#1f1f1f" /> :
          <Image accessible={false} accessibilityIgnoresInvertColors source={require('../../../assets/images/auth/google-g.png')} style={styles.logo} />}
        <Text style={styles.label}>Continuar con Google</Text>
      </ScalePressable>
    ) : checking ? (
      <View accessibilityLiveRegion="polite" style={styles.button}>
        <ActivityIndicator size="small" color={colors.brand} />
        <AppText variant="bodySmall" color="textSecondary" style={{ flexShrink: 1 }}>Comprobando Google…</AppText>
      </View>
    ) : enabled && provider.isError ? (
      <Button variant="ghost" title="Reintentar acceso con Google" disabled={disabled} loading={provider.isFetching} onPress={() => { void provider.refetch(); }} />
    ) : null}
    {!fallback && (
      <ScalePressable testID="email-choice" accessibilityRole="button" accessibilityLabel="Continuar con correo"
        accessibilityState={{ expanded: emailOpen, disabled: disabled || auth.googleBusy }}
        disabled={disabled || auth.googleBusy} onPress={() => setEmailOpen(value => !value)}
        style={[styles.button, { backgroundColor: colors.surface, borderColor: emailOpen ? colors.brand : colors.borderStrong, borderWidth: 1 }]}>
        <Icon name="mail" size={18} />
        <AppText variant="button" align="center" style={{ flexShrink: 1 }}>Continuar con correo</AppText>
        <Icon name={emailOpen ? 'chevron-up' : 'chevron-down'} size={16} />
      </ScalePressable>
    )}
    {fallback || emailOpen ? children : null}
  </>;
}

const styles = StyleSheet.create({
  button: { minHeight: 52, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 10,
    alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  google: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#747775' },
  dimmed: { opacity: 0.68 },
  logo: { width: 20, height: 20 },
  label: { color: '#1f1f1f', flexShrink: 1, textAlign: 'center', fontSize: 16, fontWeight: '500' },
});
