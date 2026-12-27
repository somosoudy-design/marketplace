import type { ProductCard as Card } from '@kora/api';
import { memo, useCallback, useEffect, useRef, type ComponentProps } from 'react';
import { router } from 'expo-router';
import { useCardMetadata } from '@/lib/catalog-selection';
import { useTheme } from '@/theme';
import { Text } from '@/components/ui/Text';
import { ScalePressable } from '@/components/ui/Pressable';
import { Icon } from '@/components/ui/Icon';
import { FlatList, useWindowDimensions, View, type ViewToken } from 'react-native';
import { recordClick, recordImpressions, useTrackingEnabled } from '@/lib/impressions';
import { Skeleton, ProductCardSkeleton } from '@/components/ui/Skeleton';
import { ProductCard as ReviewedCard } from './ProductCard';
import { ProductFavorite } from './ProductFavorite';

export const MAX_CONTENT = 1100;

export function useGridColumns() {
  const { width } = useWindowDimensions();
  const content = Math.min(width, MAX_CONTENT);
  const columns = content >= 900 ? 4 : content >= 600 ? 3 : 2;
  const gap = 12;
  const cardWidth = Math.floor((content - 32 - gap * (columns - 1)) / columns);
  return { columns, gap, cardWidth };
}

/** Horizontal product rail with a peek of the next card, so it reads as scrollable. */
export function ProductRail({
  products,
  loading,
  testID,
  slot,
}: {
  products: Card[];
  loading?: boolean;
  testID?: string;
  slot?: string;
}) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(Math.round((Math.min(width, MAX_CONTENT) - 32) / 2.2), 200);
  const tracking = useTrackingEnabled();
  const dragged = useRef(false);
  const slotRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    slotRef.current = tracking ? slot : undefined;
  }, [tracking, slot]);
  // cards revealed by swiping sideways count as impressions; the first ones are counted by the enclosing TrackedSection
  const onViewable = useCallback(({ viewableItems }: { viewableItems: ViewToken<Card>[] }) => {
    if (dragged.current && slotRef.current)
      recordImpressions(
        slotRef.current,
        viewableItems.map((v) => v.item.id),
      );
  }, []);
  if (loading) {
    return (
      <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16 }}>
        {[0, 1, 2].map((i) => (
          <ProductCardSkeleton key={i} width={cardWidth} />
        ))}
      </View>
    );
  }
  return (
    <FlatList
      testID={testID}
      horizontal
      data={products}
      keyExtractor={(p) => p.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
      snapToInterval={cardWidth + 12}
      decelerationRate="fast"
      onScrollBeginDrag={() => (dragged.current = true)}
      onViewableItemsChanged={onViewable}
      viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
      renderItem={({ item, index }) => (
        <ProductCard product={item} width={cardWidth} slot={slot} priority={index < 3 ? 'high' : 'normal'} />
      )}
      initialNumToRender={4}
      windowSize={5}
    />
  );
}

/** Keep an unresolved request separate from a confirmed stock or option status.
 * Both components observe the same cached, actor-scoped metadata batch. */
export const ProductCard = memo(function ProductCard(props: ComponentProps<typeof ReviewedCard>) {
  const query = useCardMetadata(props.product.id);
  if (query.isSuccess) return <ReviewedCard {...props} />;
  return (
    <AwaitingCard
      {...props}
      offline={query.fetchStatus === 'paused'}
      failed={query.isError && !query.isFetching}
      retry={() => void query.refetch()}
    />
  );
});

function AwaitingCard({
  product,
  width,
  slot,
  offline,
  failed,
  retry,
}: ComponentProps<typeof ReviewedCard> & { offline: boolean; failed: boolean; retry: () => void }) {
  const { colors } = useTheme();
  const pending = !offline && !failed;
  const message = offline ? 'Sin conexión' : failed ? 'Falta consultar las opciones' : 'Cargando opciones…';
  return (
    <View
      testID={'product-pending-' + product.slug}
      style={{
        width,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        backgroundColor: colors.surface,
        overflow: 'hidden',
      }}
    >
      <ScalePressable
        accessibilityRole="link"
        accessibilityLabel={product.title + ', ' + message}
        accessibilityState={{ busy: pending }}
        onPress={() => {
          if (slot) recordClick(slot, product.id);
          router.push({ pathname: '/product/[id]', params: { id: product.id } });
        }}
        scaleTo={0.985}
      >
        <View style={{ margin: 5 }}>
          {pending ? (
            <Skeleton height={width - 12} radius={7} />
          ) : (
            <View
              style={{
                height: width - 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.background,
                borderRadius: 7,
              }}
            >
              <Icon name="shopping-bag" size={24} color={colors.textMuted} />
            </View>
          )}
        </View>
        <View style={{ padding: 10, gap: 6 }}>
          <Text variant="bodySmall" style={{ fontFamily: 'PlusJakartaSans_600SemiBold', letterSpacing: -0.1 }}>
            {product.title}
          </Text>
          <Text variant="caption" color="textSecondary">
            {message}
          </Text>
        </View>
      </ScalePressable>
      {failed && !offline ? (
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel={'Reintentar opciones de ' + product.title}
          onPress={retry}
          style={{ minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' }}
        >
          <Text variant="label" color="brand">
            Reintentar
          </Text>
        </ScalePressable>
      ) : null}
      <View style={{ position: 'absolute', top: 7, right: 7 }}>
        <ProductFavorite id={product.id} slug={product.slug} onPhoto />
      </View>
    </View>
  );
}
