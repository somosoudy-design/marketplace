import type { ProductColorSummary } from '@kora/core';
import { View } from 'react-native';
import { ColorDot, colorFill } from '@/components/ui/ColorDot';
import { ScalePressable } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme';

interface Props {
  slug: string;
  options: ProductColorSummary[];
  choiceId?: string;
  width: number;
  onSelect: (variantId: string) => void;
  onOpen: () => void;
}

/** Reserve whole touch targets even on a two-column phone. Unknown finishes keep their name. */
export function CardColors({ slug, options, choiceId, width, onSelect, onOpen }: Props) {
  const { colors } = useTheme();
  const current = options.find((c) => c.variant_ids.includes(choiceId ?? ''));
  if (!options.length) return null;
  const description = current
    ? current.value + (current.available_variant_ids.length ? '' : ' · agotado')
    : 'Ver colores';
  const slots = Math.max(1, Math.floor((width - 6) / 44));
  const named = options.some((c) => !colorFill(c.value));
  const shown = options.length > slots ? options.slice(0, Math.max(1, slots - 1)) : options;
  const more = options.length - shown.length;
  return (
    <View testID={`card-colors-${slug}`} style={{ paddingHorizontal: 2, paddingBottom: 4 }}>
      {options.length === 1 || named ? (
        <ScalePressable
          accessibilityRole="link"
          accessibilityLabel={`${description}, ver ${options.length === 1 ? 'producto' : 'todos los colores'}`}
          focusInset
          onPress={onOpen}
          style={{ minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 8 }}
        >
          {current && <ColorDot label={current.value} />}
          <Text variant="caption" color="textSecondary" style={{ flexShrink: 1 }}>
            {description}
          </Text>
          {options.length > 1 ? (
            <Text variant="label" color="brand">
              +{options.length - 1}
            </Text>
          ) : null}
        </ScalePressable>
      ) : (
        <>
          <Text
            variant="caption"
            color="textSecondary"
            accessibilityLiveRegion="polite"
            style={{ paddingHorizontal: 8 }}
          >
            {description}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
            {shown.map((color) => {
              const selected = color.variant_ids.includes(choiceId ?? '');
              const soldOut = !color.available_variant_ids.length;
              return (
                <ScalePressable
                  key={color.value}
                  accessibilityRole="button"
                  accessibilityLabel={`Color ${color.value}${soldOut ? ', agotado' : ''}`}
                  accessibilityState={{ selected }}
                  aria-pressed={selected}
                  focusInset
                  onPress={() => {
                    haptics.select();
                    onSelect(color.available_variant_ids[0] ?? color.variant_ids[0]!);
                  }}
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      borderWidth: 2,
                      borderColor: selected ? colors.brand : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ColorDot label={color.value} />
                    {soldOut && (
                      <View
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          width: 24,
                          height: 3,
                          borderWidth: 0.5,
                          borderColor: colors.surface,
                          backgroundColor: colors.text,
                          transform: [{ rotate: '-45deg' }],
                        }}
                      />
                    )}
                  </View>
                </ScalePressable>
              );
            })}
            {more > 0 && (
              <ScalePressable
                accessibilityRole="link"
                accessibilityLabel={`Ver ${more} ${more === 1 ? 'color más' : 'colores más'}`}
                onPress={onOpen}
                focusInset
                style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text variant="label" color="brand">
                  +{more}
                </Text>
              </ScalePressable>
            )}
          </View>
        </>
      )}
    </View>
  );
}
