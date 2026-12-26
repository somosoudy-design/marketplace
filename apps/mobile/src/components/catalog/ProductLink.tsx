import { useQuery } from '@tanstack/react-query';
import { choiceSize } from '@kora/api';
import { MAYAMI_STORE_ID } from '@kora/core/store-link';
import { Redirect, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { ScalePressable } from '@/components/ui/Pressable';
import { EmptyState, ErrorState, OfflineState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { api } from '@/lib/supabase';
import { useTheme } from '@/theme';
import { ProductImage } from './ProductImage';

function ProductLinkFrame({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top + 6, backgroundColor: theme.colors.background }}>
      <View style={{ paddingHorizontal: 16, alignItems: 'flex-start' }}>
        <IconButton
          icon="chevron-left"
          label="Volver"
          tone="surface"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 20, width: '100%', maxWidth: 660, alignSelf: 'center' }}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function ProductDestination({ id, variant }: { id?: string; variant?: string }) {
  if (!id)
    return (
      <ProductLinkFrame>
        <EmptyState
          icon="package"
          title="Este producto no está disponible"
          body="El enlace puede ser antiguo o el producto fue retirado por la tienda."
          action="Ver catálogo"
          onAction={() => router.replace('/explore')}
        />
      </ProductLinkFrame>
    );
  if (variant === '')
    return (
      <ProductLinkFrame>
        <EmptyState
          icon="package"
          title="No pudimos identificar la opción"
          body="Abre la ficha para elegir el color o la presentación antes de comprar."
          action="Ver todas las opciones"
          onAction={() => router.replace({ pathname: '/product/[id]', params: { id } })}
        />
      </ProductLinkFrame>
    );
  return <Redirect href={{ pathname: '/product/[id]', params: { id, ...(variant ? { variant } : {}) } }} />;
}

export function LegacyProductLink({ slug, variant }: { slug: string; variant?: string }) {
  const [page, setPage] = useState(1);
  const theme = useTheme();
  const q = useQuery({
    queryKey: ['public-product-slug', slug, variant ?? null, page],
    async queryFn() {
      const items = await api.catalog.productMatchesBySlug(slug, page);
      const exact = page === 1 && items.length === 1 ? items[0] : await api.catalog.productForVariant(items, variant);
      return { items, exact };
    },
    gcTime: 0,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  if (q.fetchStatus === 'paused')
    return (
      <ProductLinkFrame>
        <OfflineState />
      </ProductLinkFrame>
    );
  if (q.isError)
    return (
      <ProductLinkFrame>
        <ErrorState
          onRetry={() => void q.refetch()}
          message="No pudimos consultar las fichas de este producto. Vuelve a intentarlo."
        />
      </ProductLinkFrame>
    );
  if (!q.data || !q.isFetchedAfterMount)
    return (
      <ProductLinkFrame>
        <ActivityIndicator
          style={{ marginTop: 50 }}
          accessibilityLabel="Buscando producto"
          color={theme.colors.brand}
        />
      </ProductLinkFrame>
    );
  const { items, exact } = q.data;
  if (exact || (!items.length && page === 1)) return <ProductDestination id={exact?.id} variant={variant} />;
  return (
    <ProductLinkFrame>
      <View style={{ gap: 12, padding: 16 }}>
        <Text accessibilityRole="header" variant="displayM">
          {items.length ? 'Elige la tienda' : 'No hay más coincidencias'}
        </Text>
        {items.length ? (
          <Text color="textSecondary">
            {variant !== undefined
              ? 'No encontramos la opción indicada en estas fichas. Revisa las opciones de la tienda antes de comprar.'
              : 'Varias tiendas usan este enlace. Elige la ficha que quieres consultar.'}
          </Text>
        ) : null}
        {items.slice(0, choiceSize).map((p) => {
          const name = p.store_id === MAYAMI_STORE_ID ? 'MAYAMI' : p.store_name;
          return (
            <ScalePressable
              key={p.id}
              accessibilityRole="link"
              accessibilityLabel={name + ', ' + p.title}
              onPress={() => router.replace({ pathname: '/product/[id]', params: { id: p.id } })}
              style={{
                padding: 10,
                borderRadius: 14,
                backgroundColor: theme.colors.surface,
                borderWidth: 1,
                borderColor: theme.colors.border,
                flexDirection: 'row',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <View style={{ width: 64 }}>
                <ProductImage
                  productId={p.id}
                  path={p.image_path}
                  productIsDemo={p.is_demo}
                  radius={8}
                  aspect={1}
                  fit="contain"
                />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="subtitle">{name}</Text>
                <Text variant="bodySmall" color="textSecondary">
                  {p.title}
                </Text>
              </View>
              <Icon name="chevron-right" color={theme.colors.brand} size={18} />
            </ScalePressable>
          );
        })}
        {page > 1 ? <Button title="Anterior" variant="secondary" onPress={() => setPage(page - 1)} /> : null}
        {items.length > choiceSize ? (
          <Button title="Siguiente" variant="secondary" onPress={() => setPage(page + 1)} />
        ) : null}
        <Button title="Ver todo el catálogo" variant="ghost" onPress={() => router.replace('/explore')} />
      </View>
    </ProductLinkFrame>
  );
}
