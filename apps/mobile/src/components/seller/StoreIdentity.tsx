import {
  accents,
  labels,
  profileFields,
  type Editable,
  type ProfileFields,
  type ProfileChoice,
  type Picture,
} from '@kora/core/store-profile';
import type { Store } from '@kora/api';
import { storeAccents } from '@kora/design-tokens';
import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Layout';
import { Text } from '@/components/ui/Text';
import { ScalePressable } from '@/components/ui/Pressable';
import { Icon } from '@/components/ui/Icon';
import type { PickedImage } from '@/components/seller/SellerImage';
import { storeImage } from '@/lib/supabase';
import { useTheme } from '@/theme';
import { haptics } from '@/lib/haptics';

export type Pictures = Partial<Record<Picture, PickedImage>>;
type Shade = ProfileFields['accent'];

function Photo({ uri, alt, initial }: { uri?: string | null; alt: string; initial?: string }) {
  const [bad, setBad] = useState<string>();
  const { colors } = useTheme();
  if (!uri && !initial)
    return (
      <View
        accessible={false}
        style={{
          position: 'absolute',
          top: -76,
          right: 10,
          width: 220,
          height: 220,
          borderRadius: 115,
          borderWidth: 32,
          borderColor: 'rgba(255,255,255,0.13)',
          transform: [{ scaleX: 1.35 }, { rotate: '-25deg' }],
        }}
      />
    );
  if (!uri || bad === uri)
    return initial ? (
      <Text variant="title" color="brand" align="center">
        {initial}
      </Text>
    ) : (
      <Icon name="image" size={24} color="#FFFFFF" />
    );
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={alt}
      contentFit={initial ? 'contain' : 'cover'}
      onError={() => setBad(uri)}
      style={{ width: '100%', height: '100%', backgroundColor: initial ? colors.surface : undefined }}
    />
  );
}
export function Identity({
  base,
  fields,
  images,
  disabled,
  pick,
  undo,
}: {
  base: Store;
  fields: ProfileFields;
  images: Pictures;
  disabled: boolean;
  pick: (key: Picture) => void;
  undo: (key: Picture) => void;
}) {
  const { colors } = useTheme();
  const name = fields.name.trim();
  const shade = storeAccents[fields.accent];
  const initial = name.slice(0, 1).toUpperCase() || 'M';
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View
        style={{
          height: 92,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: shade,
        }}
      >
        <Photo uri={images.cover?.uri ?? storeImage(base.cover_path)} alt="Vista previa de portada" />
      </View>
      <View style={{ paddingHorizontal: 14, paddingBottom: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View
            style={{
              width: 62,
              height: 62,
              marginTop: -17,
              backgroundColor: colors.surface,
              borderWidth: 3,
              borderColor: colors.surface,
              borderRadius: 16,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: '100%',
                height: '100%',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.brandSoft,
              }}
            >
              <Photo
                uri={images.logo?.uri ?? storeImage(base.logo_path)}
                alt="Vista previa de logotipo"
                initial={initial}
              />
            </View>
          </View>
          <View style={{ flex: 1, gap: 3, paddingTop: 10 }}>
            <Text variant="title" numberOfLines={2} testID="store-preview-name">
              {name || 'Tu tienda'}
            </Text>
            {fields.tagline.trim() ? (
              <Text color="textSecondary" variant="bodySmall" numberOfLines={2}>
                {fields.tagline.trim()}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['logo', 'cover'] as const).map((key) => (
            <Button
              key={key}
              title={key === 'logo' ? 'Logotipo' : labels[key]}
              icon="image"
              accessibilityLabel={key === 'logo' ? 'Cambiar logotipo' : 'Cambiar portada'}
              testID={'store-pick-' + key}
              style={{ flexGrow: 1, flexBasis: 108 }}
              disabled={disabled}
              variant="secondary"
              onPress={() => pick(key)}
            />
          ))}
        </View>
        {(['logo', 'cover'] as const).map((key) =>
          images[key] ? (
            <Button
              key={key}
              variant="ghost"
              title={key === 'logo' ? 'Deshacer cambio de logo' : 'Deshacer cambio de portada'}
              testID={'store-undo-' + key}
              disabled={disabled}
              onPress={() => undo(key)}
            />
          ) : null,
        )}
      </View>
    </Card>
  );
}

export function Palette({
  value,
  select,
  disabled,
}: {
  value: Shade;
  select: (shade: Shade) => void;
  disabled: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Text variant="label">Color de la tienda</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(accents) as Shade[]).map((shade) => {
          const on = value === shade;
          return (
            <ScalePressable
              key={shade}
              accessibilityRole="button"
              accessibilityLabel={accents[shade]}
              accessibilityState={{ selected: on, disabled }}
              aria-pressed={on}
              disabled={disabled}
              testID={'store-accent-' + shade}
              onPress={() => {
                haptics.select();
                select(shade);
              }}
              style={{
                flexBasis: 115,
                flexGrow: 1,
                borderWidth: 2,
                borderColor: on ? colors.brand : colors.border,
                backgroundColor: on ? colors.brandSoft : colors.surface,
                minHeight: 46,
                borderRadius: 12,
                flexDirection: 'row',
                gap: 6,
                padding: 7,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  height: 17,
                  width: 17,
                  borderRadius: 12,
                  backgroundColor: storeAccents[shade],
                  borderColor: colors.border,
                  borderWidth: 1,
                }}
              />
              <Text variant="label" style={{ flexShrink: 1 }}>
                {accents[shade]}
              </Text>
              {on ? <Icon name="check" size={15} color={colors.brand} /> : null}
            </ScalePressable>
          );
        })}
      </View>
    </View>
  );
}

export function ConflictOptions({
  row,
  local,
  images,
  conflicts,
  choices,
  choose,
}: {
  row: Store;
  local: ProfileFields;
  images: Pictures;
  conflicts: Editable[];
  choices: ProfileChoice;
  choose: (key: Editable, source: 'current' | 'local') => void;
}) {
  const current = profileFields(row);
  const { colors } = useTheme();
  return (
    <Card testID="store-changes" style={{ gap: 14 }}>
      <Text variant="title" accessibilityRole="header">
        Hay dos versiones
      </Text>
      <Text color="textSecondary">Elige qué conservar en cada campo. Los demás cambios se combinan al guardar.</Text>
      {conflicts.map((field) => (
        <View key={field} style={{ gap: 8 }}>
          <Text variant="subtitle">{labels[field]}</Text>
          {(['current', 'local'] as const).map((kind) => {
            const mine = kind === 'local',
              on = choices[field] === kind;
            const value = mine ? local : current;
            const title = mine ? 'Mi cambio' : 'Versión actual';
            return (
              <ScalePressable
                key={kind}
                testID={'store-choose-' + field + '-' + kind}
                accessibilityRole="button"
                aria-pressed={on}
                accessibilityState={{ selected: on }}
                style={{
                  padding: 12,
                  gap: 8,
                  borderRadius: 12,
                  borderWidth: 2,
                  borderColor: on ? colors.brand : colors.border,
                  backgroundColor: on ? colors.brandSoft : colors.surface,
                }}
                onPress={() => choose(field, kind)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text variant="label" style={{ flex: 1 }}>
                    {title}
                  </Text>
                  {on ? <Icon name="check" color={colors.brand} /> : null}
                </View>
                {field === 'logo' || field === 'cover' ? (
                  mine || row[(field + '_path') as 'logo_path' | 'cover_path'] ? (
                    <View
                      style={{
                        height: 98,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: colors.surfaceSunken,
                      }}
                    >
                      <Photo
                        uri={mine ? images[field]?.uri : storeImage(field === 'logo' ? row.logo_path : row.cover_path)}
                        alt={title + ' de ' + labels[field]}
                        initial={field === 'logo' ? 'M' : undefined}
                      />
                    </View>
                  ) : (
                    <Text variant="bodySmall" color="textSecondary">
                      Sin imagen
                    </Text>
                  )
                ) : (
                  <Text variant="bodySmall" color="textSecondary">
                    {field === 'accent' ? accents[value.accent] : value[field].trim() || 'Sin texto'}
                  </Text>
                )}
              </ScalePressable>
            );
          })}
        </View>
      ))}
    </Card>
  );
}
