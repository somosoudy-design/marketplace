import { Image, type ImageStyle } from 'expo-image';
import { Platform, View, type StyleProp } from 'react-native';
import { useTheme } from '@/theme';
import { Text } from '@/components/ui/Text';
import { isLegacyMayamiStoreLogo } from '@/lib/store-logo';
import { storeImage } from '@/lib/supabase';

const mayamiIcon = require('../../../assets/images/mayami/android-icon.png');

/** Leave other stores and any future owner-uploaded logo untouched. */
export function StoreLogo({
  id,
  path,
  style,
  label,
  fit = 'cover',
  onError,
}: {
  id: string;
  path: string;
  style?: StyleProp<ImageStyle>;
  label?: string;
  onError?: () => void;
  fit?: 'contain' | 'cover';
}) {
  const legacy = Platform.OS !== 'ios' && isLegacyMayamiStoreLogo(id, path);
  return (
    <Image
      onError={onError}
      testID={legacy ? 'mayami-store-logo' : undefined}
      source={legacy ? mayamiIcon : { uri: storeImage(path) ?? undefined }}
      accessibilityLabel={label ?? ''}
      accessible={!!label}
      style={style}
      contentFit={fit}
      transition={legacy ? 0 : 150}
    />
  );
}

export function StoreInitials({ name, radius = 12 }: { name: string; radius?: number }) {
  const { colors } = useTheme();
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => /^\p{L}|^\p{N}/u.test(word));
  const initials = words
    .filter((word) => !/^(de|del|la|los|las|el|y)$/i.test(word))
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();
  return (
    <View
      testID="store-initials"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        flex: 1,
        backgroundColor: colors.brandSoft,
        borderRadius: radius,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant="title" color="brand" maxFontSizeMultiplier={1} numberOfLines={1}>
        {initials || Array.from(name.trim())[0]}
      </Text>
    </View>
  );
}
