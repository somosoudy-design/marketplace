import type { KeyboardEvent, ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '@/theme';
import { Text } from './Text';
import { IconButton } from './IconButton';

/** Bottom sheet with a grab handle, a scrim that closes it and a scrollable body. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  footer,
  testID,
  step,
  dismissible = true,
}: {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
  /** A new sheet step starts at the top, without stacking native modals. */
  step?: string;
  /** Keep an in-flight operation and its result visible. */ dismissible?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const close = () => {
    if (dismissible) onClose();
  };
  return (
    <Modal
      {...(Platform.OS === 'web' ? { accessibilityLabel: title || 'Opciones' } : {})}
      visible={visible}
      animationType={reduced ? 'none' : 'slide'}
      transparent
      onRequestClose={close}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        enabled={Platform.OS === 'ios'}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', paddingTop: step ? insets.top : 0 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          disabled={!dismissible}
          onPress={close}
          style={{ position: 'absolute', inset: 0, backgroundColor: t.colors.overlay }}
        />
        <View
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={close}
          {...(Platform.OS === 'web'
            ? {
                onKeyDown: (event: KeyboardEvent) => {
                  // RN Web activates its Escape listener after the opening animation; respond during it too.
                  // A multi-step sheet stays mounted. Let the native RN Web
                  // keyup handler move exactly one step, never both key events.
                  if (!step && event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    close();
                  }
                },
              }
            : {})}
          style={{
            backgroundColor: t.colors.surface,
            borderTopLeftRadius: t.radii.xl,
            borderTopRightRadius: t.radii.xl,
            paddingBottom: insets.bottom + 16,
            paddingTop: 10,
            width: '100%',
            maxWidth: 640,
            alignSelf: 'center',
            maxHeight: step ? '96%' : '88%',
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 5,
              borderRadius: 3,
              backgroundColor: t.colors.borderStrong,
              marginBottom: 12,
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: 20,
              paddingRight: 12,
              gap: 12,
              marginBottom: 12,
            }}
          >
            {title ? (
              <Text variant="title" style={{ flex: 1 }} accessibilityRole="header">
                {title}
              </Text>
            ) : (
              <View style={{ flex: 1 }} />
            )}
            <IconButton
              icon="x"
              label="Cerrar opciones"
              disabled={!dismissible}
              onPress={close}
              tone="surface"
              testID={testID ? `${testID}-close` : undefined}
            />
          </View>
          <ScrollView
            key={step}
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer ? (
            <View
              style={{
                paddingHorizontal: 20,
                paddingTop: 12,
                marginTop: 8,
                gap: 10,
                borderTopWidth: 1,
                borderColor: t.colors.border,
              }}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
