import { filterSaved } from '@kora/api';
import { useQuery } from '@tanstack/react-query';
import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_CONTENT, ProductCard, useGridColumns } from '@/components/catalog/ProductGrid';
import { RememberFavorite } from '@/components/catalog/ProductFavorite';
import { ExhibitionNotice } from '@/components/catalog/ExhibitionNotice';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { Banner, EmptyState, ErrorState, OfflineState } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { FindField } from '@/components/ui/FindField';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import { authTarget } from '@/lib/auth-navigation';
import { useFavorites } from '@/lib/hooks';
import { captureActorApi } from '@/lib/actor-api';
import { api } from '@/lib/supabase';
import { useTheme } from '@/theme';

export default function FavoritesScreen() {
  const { user, ready } = useAuth();
  return ready ? (
    <FavoritesList key={user?.id ?? 'guest'} actor={user?.id} />
  ) : (
    <View accessibilityRole="progressbar" accessibilityLabel="Consultando favoritos" />
  );
}
function FavoritesList({ actor }: { actor?: string }) {
  const t = useTheme();
  const grid = useGridColumns();
  const insets = useSafeAreaInsets();
  const fav = useFavorites();
  const focused = useIsFocused();
  const [find, setFind] = useState('');
  const [last, remember] = useState<string | null>(null);
  const [retry, setRetry] = useState(false);
  // Keep the heart control mounted until a write finishes. Query only the product ids belonging to this session.
  const ids = [...new Set([...fav.ids, ...fav.working])];
  const sorted = [...ids].sort();
  const scope = actor ?? 'guest';
  const products = useQuery({
    queryKey: ['favorite-products', scope, sorted],
    queryFn: async () => {
      if (!actor) return api.catalog.cardsByIds(sorted);
      const bound = await captureActorApi(actor);
      const cards = await bound.api.catalog.cardsByIds(sorted);
      await bound.assertCurrent();
      return cards;
    },
    enabled: focused && !!ids.length && !fav.syncing,
    placeholderData: (previous, query) => (query?.queryKey[1] === scope ? previous : undefined),
    gcTime: 60_000,
  });
  const cards = new Map(products.data?.map((p) => [p.id, p] as const));
  const items = ids.flatMap((id) => {
    const value = cards.get(id);
    return value ? [value] : [];
  });
  const matches = filterSaved(items, find);
  const single = matches.length === 1;
  const hasIds = ids.length > 0;
  const offline = fav.paused || products.fetchStatus === 'paused';
  const waiting = (!fav.syncError && fav.loading) || (hasIds && (products.isLoading || products.isPlaceholderData));
  const detailFailure = hasIds && products.isError;
  const missing =
    hasIds &&
    products.isSuccess &&
    !products.isFetching &&
    !products.isPlaceholderData &&
    !fav.loading &&
    !fav.working.length
      ? ids.length - items.length
      : 0;
  const refresh = async () => {
    const check = await fav.retry();
    if (!check.isError && ids.length) await products.refetch();
  };
  const undo = (id: string) => {
    if (fav.isPending(id)) return;
    setRetry(false);
    if (
      !fav.toggle(
        { productId: id, on: true },
        {
          onSuccess: () => {
            remember(null);
            setFind('');
          },
          onError: () => setRetry(true),
        },
      )
    )
      setRetry(true);
  };
  const enter = () => router.push(authTarget('/sign-in', '/favorites'));
  const explore = () => router.navigate('/explore');
  const queryActive = !!find.trim() && !!items.length;
  const total = ids.length;
  const header = (
    <View style={{ paddingHorizontal: 16, gap: 10, paddingVertical: hasIds ? 12 : 0 }}>
      <ExhibitionNotice />
      {fav.syncError ? (
        <View testID="favorites-sync-pending" style={{ gap: 8 }}>
          <Banner tone="warning" title="Favoritos por incorporar" body={fav.syncError} />
          <Button
            testID="favorites-sync-retry"
            title="Reintentar"
            variant="secondary"
            loading={fav.syncing}
            onPress={() => {
              void fav.retrySync().catch(() => undefined);
            }}
          />
        </View>
      ) : null}
      {hasIds ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 132, gap: 4 }}>
            <Text variant="label" testID="favorites-count" accessibilityLiveRegion="polite">
              {total === 1 ? '1 producto guardado' : total + ' productos guardados'}
            </Text>
            {!actor ? (
              <Text color="textSecondary" variant="caption">
                En este dispositivo
              </Text>
            ) : null}
          </View>
          <Button variant="ghost" title="Explorar" onPress={explore} />
        </View>
      ) : null}
      {(items.length >= 4 || find) && hasIds ? (
        <FindField testID="favorites-search" label="Buscar en favoritos" value={find} onChange={setFind} />
      ) : null}
      {queryActive && matches.length ? (
        <Text variant="bodySmall" color="textSecondary" accessibilityLiveRegion="polite">
          {matches.length === 1 ? '1 coincidencia' : matches.length + ' coincidencias'}
        </Text>
      ) : null}
      {offline && items.length ? (
        <Banner tone="warning" body="Sin conexión. Los precios y las existencias pueden haber cambiado." />
      ) : null}
      {(fav.error || detailFailure) && items.length ? (
        <View style={{ gap: 8 }}>
          <Banner tone="warning" body="No pudimos actualizar toda la lista. Conservamos los favoritos guardados." />
          <Button title="Reintentar" variant="secondary" onPress={refresh} />
        </View>
      ) : null}
      {missing > 0 ? (
        <View testID="favorites-unlisted" style={{ gap: 6 }}>
          <Banner
            tone="info"
            body={
              missing === 1
                ? 'Un favorito ya no aparece en el catálogo. Sigue en tu lista.'
                : missing + ' favoritos ya no aparecen en el catálogo. Siguen en tu lista.'
            }
          />
          <Button variant="ghost" title="Actualizar lista" onPress={refresh} />
        </View>
      ) : null}
    </View>
  );

  const empty = offline ? (
    <OfflineState />
  ) : waiting ? (
    <View style={{ flexDirection: 'row', gap: grid.gap, padding: 16 }}>
      {[0, 1].map((i) => (
        <ProductCardSkeleton key={i} width={grid.cardWidth} />
      ))}
    </View>
  ) : fav.error || detailFailure ? (
    <ErrorState message="No pudimos cargar tus favoritos." onRetry={refresh} />
  ) : queryActive ? (
    <EmptyState
      icon="search"
      title="Sin coincidencias"
      body="Prueba con otro nombre, categoría o tienda."
      action="Ver todos"
      onAction={() => setFind('')}
    />
  ) : hasIds || fav.syncError ? null : (
    <View style={{ paddingHorizontal: 16 }}>
      <EmptyState
        icon="heart"
        title={actor ? 'Aún no tienes favoritos' : 'Guarda lo que te gusta'}
        body={
          actor
            ? 'Toca el corazón en un producto para encontrarlo aquí.'
            : 'Toca el corazón para guardar productos en este dispositivo. Si ya tienes favoritos en tu cuenta, inicia sesión.'
        }
        action="Explorar"
        onAction={explore}
      />
      {!actor ? <Button title="Iniciar sesión" variant="secondary" full onPress={enter} /> : null}
    </View>
  );
  return (
    <RememberFavorite.Provider
      value={(id) => {
        remember(id);
        setRetry(false);
      }}
    >
      <FlatList
        testID="favorites-list"
        key={grid.columns}
        data={matches}
        numColumns={grid.columns}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: t.colors.background }}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 28,
          width: '100%',
          maxWidth: MAX_CONTENT,
          alignSelf: 'center',
        }}
        columnWrapperStyle={
          grid.columns > 1
            ? { gap: grid.gap, paddingHorizontal: 16, justifyContent: single ? 'center' : 'flex-start' }
            : undefined
        }
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListHeaderComponent={header}
        ListFooterComponent={
          !actor && hasIds ? (
            <View style={{ padding: 16 }}>
              <Button title="Iniciar sesión" variant="secondary" onPress={enter} />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <ProductCard product={item} width={single ? Math.min(300, grid.cardWidth * 2 + grid.gap) : grid.cardWidth} />
        )}
        ListEmptyComponent={empty}
      />
      {last && (!fav.ids.has(last) || fav.isPending(last)) ? (
        <View
          testID="favorites-removed"
          style={{
            padding: 12,
            paddingBottom: Math.max(12, insets.bottom),
            backgroundColor: t.colors.surface,
            borderTopWidth: 1,
            borderColor: t.colors.border,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              maxWidth: 688,
              width: '100%',
              alignSelf: 'center',
              flexWrap: 'wrap',
              gap: 4,
              alignItems: 'center',
            }}
          >
            <Text
              style={{ flex: 1, minWidth: 108 }}
              variant="bodySmall"
              accessibilityLiveRegion="polite"
              color={retry ? 'danger' : 'text'}
            >
              {retry ? 'No pudimos recuperarlo.' : 'Quitado de favoritos'}
            </Text>
            <Button
              testID="favorite-undo"
              title={retry ? 'Reintentar' : 'Deshacer'}
              variant="ghost"
              loading={fav.isPending(last)}
              onPress={() => undo(last)}
            />
            <IconButton label="Cerrar aviso" icon="x" onPress={() => remember(null)} />
          </View>
        </View>
      ) : null}
    </RememberFavorite.Provider>
  );
}
