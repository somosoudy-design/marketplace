import { palette } from '@kora/design-tokens';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark } from '@/components/BrandMark';
import { Icon } from '@/components/ui/Icon';
import { ScalePressable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme';

export function AuthScreen({ title, description, feedback, children, footer, onBack, testID, compact = false }: {
  title: string;
  description?: string;
  feedback?: { message: string; connected: boolean };
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
  testID?: string;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const small = compact || height < 650;
  const wide = width >= 560;
  const padding = width < 350 ? 18 : 24;
  const top = insets.top + (wide && !small ? 28 : 0);
  const goBack = onBack ?? (() => { if (router.canGoBack()) router.back(); else router.replace('/'); });
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: wide ? colors.background : colors.surface }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView testID={testID} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : Platform.OS === 'android' ? 'on-drag' : 'none'}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 18), paddingTop: wide ? top : 0 }]}>
        <View style={{ overflow: 'hidden', borderRadius: wide ? 24 : 0, backgroundColor: colors.surface }}>
          <View style={[styles.hero, { paddingTop: wide ? 0 : top, height: (wide ? 0 : top) + (small ? 104 : 160) }]}>
            <Image accessibilityLabel="" accessible={false} style={StyleSheet.absoluteFill} contentFit="cover" source={require('../../../assets/images/auth/compras-violeta.webp')} />
            <LinearGradient pointerEvents="none" colors={['rgba(32,5,75,0.05)', 'rgba(32,5,75,0.40)']} style={StyleSheet.absoluteFill} />
            <View style={styles.nav}>
              <ScalePressable testID="auth-back" accessibilityRole="button" accessibilityLabel="Volver" onPress={goBack} style={styles.back}>
                <Icon name="arrow-left" color={palette.ink[0]} size={22} />
              </ScalePressable>
              <BrandMark inverse asImage compact={small} access={!small && width >= 298} />
            </View>
          </View>
          <View style={[styles.sheet, small && { paddingTop: 16, gap: 12 }, { paddingHorizontal: padding, backgroundColor: colors.surface }]}>
            <View style={{ gap: 6 }}>
              <Text accessibilityRole="header" variant={small || width < 350 ? 'displayL' : 'displayXL'}>{title}</Text>
              {feedback ? (
                <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                  <Icon name={feedback.connected ? 'circle-check' : 'wifi-off'} size={16} color={feedback.connected ? colors.brand : colors.textSecondary} />
                  <Text variant="bodySmall" color={feedback.connected ? 'brand' : 'textSecondary'} style={{ flex: 1 }}>{feedback.message}</Text>
                </View>
              ) : description ? <Text variant="body" color="textSecondary">{description}</Text> : null}
            </View>
            {children}
            {footer}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const authStyles = StyleSheet.create({
  switchRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 6 },
  switchAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  recovery: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
});

const styles = StyleSheet.create({
  content: { alignSelf: 'center', width: '100%', maxWidth: 480 },
  hero: { backgroundColor: palette.violet[900], paddingBottom: 24 },
  nav: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', top: 12, left: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(31,8,66,0.56)', justifyContent: 'center', alignItems: 'center' },
  sheet: { paddingTop: 20, paddingBottom: 16, marginTop: -24, borderTopLeftRadius: 24, borderTopRightRadius: 24, gap: 16 },
});
