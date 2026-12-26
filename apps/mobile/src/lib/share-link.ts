import { productSharePath, shareVariant } from '@kora/core/product-url';
import { useLocalSearchParams, useSegments } from 'expo-router';
import { brand } from './brand';

/** Resolve a legacy product share against the open product route. Keep non-product links unchanged. */
export function useShareLink(original: string) {
  const segments: readonly string[] = useSegments();
  const params = useLocalSearchParams<{ id?: string; variant?: string }>();
  const id = shareVariant(params.id);
  const origin = brand.publicWebOrigin;
  if (
    !id ||
    !origin ||
    segments.length !== 2 ||
    segments[0] !== 'product' ||
    segments[1] !== '[id]' ||
    !original.startsWith(origin + '/p/')
  )
    return original;
  return origin + productSharePath('', shareVariant(params.variant), id);
}
