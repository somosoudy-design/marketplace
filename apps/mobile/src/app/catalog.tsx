import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Catalog } from '@/components/catalog/Catalog';
import { EmptyState, ErrorState, OfflineState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useCategories } from '@/lib/hooks';
import { api } from '@/lib/supabase';
import { useTheme } from '@/theme';

const single = (value?: string | string[]) => (typeof value === 'string' ? value.trim() : '');
/** Resolve context from the live catalog. A shared title can be stale or unrelated to this selection. */
export default function CatalogScreen() {
  const p = useLocalSearchParams<{ category?: string; collection?: string; q?: string }>();
  const category = single(p.category);
  const slug = single(p.collection);
  const query = single(p.q);
  const categories = useCategories();
  const categoryTitle = categories.data?.find((c) => c.slug === category)?.name;
  const theme = useTheme();
  const info = useQuery({
    queryKey: ['public-collection', slug],
    enabled: !!slug,
    queryFn: () => api.catalog.collection(slug),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
  });
  const { refetch } = info;
  const end = info.data?.ends_at;
  useEffect(() => {
    if (!end) return;
    const timer = setTimeout(() => void refetch(), Math.min(2147483647, Math.max(0, Date.parse(end) - Date.now() + 1)));
    return () => clearTimeout(timer);
  }, [end, refetch, info.dataUpdatedAt]);
  const block = info.isFetchedAfterMount && !info.isError && info.fetchStatus !== 'paused' ? info.data : null;
  const invalid = Array.isArray(p.collection) || Array.isArray(p.category);
  const unavailable = invalid || (!!slug && !block);
  return (
    <>
      <Stack.Screen options={{ title: slug ? 'Colección' : categoryTitle || 'Catálogo' }} />
      {unavailable ? (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', backgroundColor: theme.colors.background }}
        >
          {slug && info.fetchStatus === 'paused' ? (
            <OfflineState />
          ) : slug && info.isError ? (
            <ErrorState
              message="No pudimos consultar la colección. Vuelve a intentarlo."
              onRetry={() => void refetch()}
            />
          ) : slug && (info.isPending || !info.isFetchedAfterMount) ? (
            <ActivityIndicator size="large" color={theme.colors.brand} accessibilityLabel="Consultando colección" />
          ) : (
            <EmptyState
              icon="search"
              title={slug ? 'Esta colección no está disponible' : 'Este enlace no está disponible'}
              body="Explora los productos del catálogo para seguir buscando."
              action="Ver todo el catálogo"
              onAction={() => router.replace('/explore')}
            />
          )}
        </ScrollView>
      ) : (
        <Catalog
          key={JSON.stringify([category, slug, query, block?.id])}
          testID="catalog-list"
          topInset={block ? 0 : 8}
          header={
            block ? (
              <View
                testID="collection-context"
                style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, gap: 4 }}
              >
                <Text variant="displayM" accessibilityRole="header">
                  {block.title}
                </Text>
                {block.subtitle ? (
                  <Text variant="bodySmall" color="textSecondary">
                    {block.subtitle}
                  </Text>
                ) : null}
                {categoryTitle ? (
                  <Text variant="caption" color="brand">
                    {categoryTitle}
                  </Text>
                ) : null}
              </View>
            ) : null
          }
          searchPlaceholder={block ? 'Buscar en esta colección' : 'Buscar productos'}
          initial={{ category: category || null, collection: slug || null, query }}
          locked={category || slug ? ['category'] : []}
        />
      )}
    </>
  );
}
