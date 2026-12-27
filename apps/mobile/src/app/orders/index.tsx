import { formatOfferPrice, buyerOrderSummary, matchesBuyerOrder } from '@kora/core';
import { useState } from 'react';
import { router } from 'expo-router';
import { FlatList, RefreshControl, View } from 'react-native';
import { ProductImage } from '@/components/catalog/ProductImage';
import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { ScalePressable } from '@/components/ui/Pressable';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState, OfflineState, StaleNotice, waitingForNetwork } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { IconButton } from '@/components/ui/IconButton';
import { paymentTone, shortDate } from '@/lib/format';
import { useOrders } from '@/lib/hooks';
import { useTheme } from '@/theme';

export default function OrdersScreen() {
  const t = useTheme();
  const orders = useOrders();
  const [query, setQuery] = useState('');
  const entries = orders.data ?? [];
  const visible = query.trim() ? entries.filter((o) => matchesBuyerOrder(o, query)) : entries;
  if (orders.isError && !orders.data) return <ErrorState error={orders.error} onRetry={() => orders.refetch()} />;
  if (waitingForNetwork(orders)) return <OfflineState />;
  return (
    <FlatList
      testID="orders-list"
      data={visible}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(o) => o.id}
      ListHeaderComponent={
        <>
          <StaleNotice q={orders} />
          {entries.length >= 4 || query ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <View style={{ flex: 1 }}>
                <TextField
                  testID="orders-search"
                  label="Buscar en mis pedidos"
                  placeholder="Producto o número"
                  autoComplete="off"
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  value={query}
                  onChangeText={setQuery}
                  maxLength={120}
                />
              </View>
              {query ? <IconButton icon="x" label="Borrar búsqueda de pedidos" onPress={() => setQuery('')} /> : null}
            </View>
          ) : null}
        </>
      }
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={{ padding: 16, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' }}
      refreshControl={
        <RefreshControl
          refreshing={orders.isRefetching}
          onRefresh={() => orders.refetch()}
          tintColor={t.colors.brand}
        />
      }
      ListEmptyComponent={
        orders.isLoading ? (
          <View style={{ gap: 12 }}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={96} radius={t.radii.lg} />
            ))}
          </View>
        ) : entries.length > 0 ? (
          <EmptyState
            icon="search"
            title="Sin coincidencias"
            body="Prueba con otro nombre o número de pedido."
            action="Ver todos mis pedidos"
            onAction={() => setQuery('')}
          />
        ) : (
          <EmptyState
            icon="receipt"
            title="Aún no tienes pedidos"
            body="Cuando compres, aquí verás el estado de cada entrega."
            action="Explorar"
            onAction={() => router.navigate('/explore')}
          />
        )
      }
      renderItem={({ item: o }) => {
        const summary = buyerOrderSummary(o);
        return (
          <ScalePressable
            testID={`order-${o.number}`}
            scaleTo={0.99}
            accessibilityRole="link"
            accessibilityLabel={[
              `Pedido ${o.number}`,
              formatOfferPrice(o.total_usd),
              summary.preview,
              shortDate(o.placed_at) + ' · ' + summary.units,
              summary.status,
              summary.payment,
            ]
              .filter(Boolean)
              .join(' ')}
            onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id } })}
            style={{
              flexDirection: 'row',
              gap: 12,
              padding: 14,
              borderRadius: t.radii.lg,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
            }}
          >
            <View style={{ flexDirection: 'row' }}>
              {o.order_items.slice(0, 2).map((i, idx) => (
                <ProductImage
                  key={idx}
                  path={i.image_path}
                  style={{ width: 52, marginLeft: idx ? -18 : 0, borderWidth: 2, borderColor: t.colors.surface }}
                  radius={t.radii.sm}
                />
              ))}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'space-between' }}>
                <Text variant="label">{o.number}</Text>
                <Text variant="label" tabular>
                  {formatOfferPrice(o.total_usd)}
                </Text>
              </View>
              {summary.preview && (
                <Text variant="bodySmall" numberOfLines={2}>
                  {summary.preview}
                </Text>
              )}
              <Text variant="caption" color="textSecondary">
                {shortDate(o.placed_at)} · {summary.units}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <Badge
                  label={summary.status}
                  tone={o.status === 'cancelled' ? 'muted' : o.status === 'completed' ? 'success' : 'brand'}
                />
                {summary.payment ? (
                  <Badge label={summary.payment} tone={summary.review ? 'info' : paymentTone(o.payment_status)} />
                ) : null}
              </View>
            </View>
            <Icon name="chevron-right" size={18} color={t.colors.textMuted} />
          </ScalePressable>
        );
      }}
    />
  );
}
