import { optionSwatchTone } from '@kora/core';
import { optionSwatchFill } from '@kora/design-tokens';
import { View } from 'react-native';
import { useTheme } from '@/theme';

export function colorFill(label: string) {
  return optionSwatchFill(label, optionSwatchTone(label));
}

export function ColorDot({ label, selected }: { label: string; selected?: boolean }) {
  const { colors } = useTheme();
  const fill = colorFill(label);
  if (!fill) return null;
  return <View accessible={false} pointerEvents="none" testID="color-swatch" style={{ width: 18, height: 18, flexShrink: 0, borderRadius: 9, borderWidth: 1, borderColor: selected ? colors.onBrand : colors.textMuted, backgroundColor: fill }} />;
}
