import { useRef, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { useTheme } from '@/theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

export function FindField({
  value,
  onChange,
  label,
  testID,
  onSubmit,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  testID: string;
  onSubmit?: () => void;
}) {
  const t = useTheme();
  const [focused, focus] = useState(false);
  const input = useRef<TextInput>(null);
  return (
    <View
      style={{
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: t.colors.surface,
        borderWidth: 2,
        borderColor: focused ? t.colors.brand : t.colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 12,
        paddingRight: 2,
        gap: 8,
      }}
    >
      <Icon name="search" size={20} color={t.colors.textMuted} />
      <TextInput
        ref={input}
        testID={testID}
        value={value}
        accessibilityLabel={label}
        placeholder={label}
        onChangeText={onChange}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        onSubmitEditing={onSubmit}
        autoCorrect={false}
        autoCapitalize="none"
        maxLength={100}
        returnKeyType="search"
        placeholderTextColor={t.colors.textMuted}
        selectionColor={t.colors.brand}
        style={[
          t.typography.body,
          { flex: 1, minWidth: 0, minHeight: 44, color: t.colors.text },
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
        ]}
      />
      {value ? (
        <IconButton
          icon="x"
          label="Borrar búsqueda"
          testID={testID + '-clear'}
          onPress={() => {
            onChange('');
            input.current?.focus();
          }}
        />
      ) : null}
    </View>
  );
}
