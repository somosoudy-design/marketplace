import { catalogParams } from '@/lib/catalog-params';
import { usePublicCollection } from '@/lib/public-collection';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Catalog } from '@/components/catalog/Catalog';
import { EmptyState, ErrorState, OfflineState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useCategories } from '@/lib/hooks';
import { useTheme } from '@/theme';

/** Resolve context from the live catalog. A shared title can be stale or unrelated to this selection. */
export default function CatalogScreen() {
  const { initial, issue } = catalogParams(useLocalSearchParams());
  const category = initial.category;
  const slug = initial.collection ?? '';
  const categories = useCategories();
  const categoryTitle = categories.data?.find((c) => c.slug === category)?.name;
  const theme = useTheme();
  const { info, block, refetch } = usePublicCollection(issue ? '' : slug);
  const unavailable = !!issue || (!!slug && !block);
  return (
    <>
      <Stack.Screen options={{ title: slug ? 'Colección' : categoryTitle || 'Catálogo' }} />
      {unavailable ? (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', backgroundColor: theme.colors.background }}
        >
          {issue ? (
            <EmptyState
              icon="funnel"
              title="No pudimos aplicar los filtros"
              body={issue}
              action="Ver el catálogo"
              onAction={() => router.replace('/explore')}
            />
          ) : slug && info.fetchStatus === 'paused' ? (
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
          key={JSON.stringify([initial, block?.id])}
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
          initial={initial}
          locked={category || slug ? ['category'] : []}
        />
      )}
    </>
  );
}
