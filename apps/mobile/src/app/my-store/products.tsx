import { isPrivateCatalogPresentation } from '@/lib/catalog-exhibition';
import { MODERATION_LABEL, presentAvailability } from '@kora/core';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { SellerProduct } from '@kora/api';
import { useState, useEffect, useRef } from 'react';
import { type ScrollView, View } from 'react-native';
import { AdvancedPanel, SellerLoading, SellerScreen, SellerScroll } from '@/components/seller/SellerScreen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Layout';
import { Price } from '@/components/ui/Price';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import { useSeller } from '@/lib/seller';
import { captureActorApi } from '@/lib/actor-api';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { FindField } from '@/components/ui/FindField';
import { useTheme } from '@/theme';
import { catalogImage } from '@/lib/supabase';

export default function SellerProductsScreen() {
  return (
    <SellerScreen>
      <Products />
    </SellerScreen>
  );
}

type Status = SellerProduct['moderation_status'];
const filters: Status[] = ['published', 'pending', 'in_review', 'rejected', 'suspended'];
const pageSize = 30;

function Products() {
  const { store } = useSeller();
  const { user } = useAuth();
  const id = store!.id;
  const actor = user!.id;
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<Status>();
  const [open, setOpen] = useState(false);
  const scroll = useRef<ScrollView>(null);
  const term = search.trim();
  const filtering = term !== name;
  useEffect(() => {
    if (!term) return;
    const timer = setTimeout(() => setName(term), 260);
    return () => clearTimeout(timer);
  }, [term]);
  const reset = () => {
    setSearch('');
    setName('');
    setStatus(undefined);
    setOpen(false);
  };
  const q = useInfiniteQuery({
    queryKey: ['seller-products', actor, id, name, status ?? 'all'],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const bound = await captureActorApi(actor);
      const results = await bound.api.seller.products(id, pageParam, pageSize + 1, { title: name, status });
      await bound.assertCurrent();
      if (results.some((item) => item.store_id !== id)) throw new Error('Revisa tu tienda y vuelve a intentarlo.');
      return { rows: results.slice(0, pageSize), next: results.length > pageSize ? pageParam + pageSize : undefined };
    },
    getNextPageParam: (last) => last.next,
    enabled: !filtering,
    staleTime: 0,
  });
  const editor = useQuery({
    queryKey: ['seller-editor-ready', actor],
    queryFn: async () => {
      const bound = await captureActorApi(actor);
      const enabled = await bound.api.seller.editorReady();
      await bound.assertCurrent();
      return enabled;
    },
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const rows = [
    ...new Map(q.data?.pages.flatMap((p) => p.rows.map((item) => [item.id, item] as const)) ?? []).values(),
  ];
  const active = !!(name || status);
  return (
    <SellerScroll
      scrollRef={scroll}
      refresh={() => {
        void q.refetch();
        void editor.refetch();
      }}
      refreshing={q.isRefetching}
    >
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Text variant="title" style={{ flexBasis: 140, flexGrow: 1, flexShrink: 1 }}>
            {store!.name}
          </Text>
          {editor.data && !editor.isError ? (
            <Button
              testID="seller-add-product"
              title="Agregar"
              accessibilityLabel="Agregar producto"
              icon="plus"
              onPress={() => router.push('/my-store/product')}
            />
          ) : null}
        </View>
        {editor.isError ? (
          <ErrorState error={editor.error} onRetry={() => editor.refetch()} />
        ) : editor.data === false ? (
          <Text color="textSecondary">Usa el panel web para agregar o editar productos.</Text>
        ) : null}
        <FindField
          testID="seller-find"
          label="Buscar por nombre"
          value={search}
          onChange={(value) => {
            setSearch(value);
            if (!value.trim()) setName('');
          }}
          onSubmit={() => setName(term)}
        />
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Chip
            icon="funnel"
            testID="seller-status"
            label={(status && MODERATION_LABEL[status]) || 'Estado'}
            selected={open || !!status}
            onPress={() => setOpen((v) => !v)}
          />
          {active ? (
            <Button title="Limpiar" variant="ghost" onPress={reset} testID="seller-clear" />
          ) : !q.isPending && !q.isError && rows.length > 0 ? (
            <Text variant="bodySmall" color="textSecondary">
              {q.hasNextPage
                ? rows.length + ' visibles'
                : rows.length === 1
                  ? '1 producto'
                  : rows.length + ' productos'}
            </Text>
          ) : null}
        </View>
        {open ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip
              label="Todos"
              selected={!status}
              onPress={() => {
                setStatus(undefined);
                setOpen(false);
              }}
            />
            {filters.map((st) => (
              <Chip
                key={st}
                testID={'seller-filter-' + st}
                label={MODERATION_LABEL[st] ?? 'Estado'}
                selected={status === st}
                onPress={() => {
                  setStatus(st === status ? undefined : st);
                  setOpen(false);
                }}
              />
            ))}
          </View>
        ) : null}
      </View>
      {filtering || q.isPending ? (
        <SellerLoading />
      ) : q.isError && !q.data ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          {active && rows.length > 0 ? (
            <Text variant="bodySmall" accessibilityLiveRegion="polite" color="textSecondary">
              {q.hasNextPage
                ? rows.length + ' resultados visibles'
                : rows.length === 1
                  ? '1 resultado'
                  : rows.length + ' resultados'}
            </Text>
          ) : null}
          {rows.length === 0 ? (
            active ? (
              <EmptyState
                icon="search"
                title="Sin coincidencias"
                body="Cambia el nombre o quita el filtro de estado."
                action="Ver todos los productos"
                onAction={reset}
              />
            ) : (
              <EmptyState
                icon="package"
                title="Aún no tienes productos"
                body="Agrega tu primer producto con fotos, precio e inventario."
              />
            )
          ) : (
            <View style={{ gap: 12 }}>
              {rows.map((product) => (
                <SellerItem key={product.id} item={product} canEdit={!!editor.data && !editor.isError} />
              ))}
            </View>
          )}
          {q.isFetchNextPageError ? (
            <ErrorState error={q.error} onRetry={() => q.fetchNextPage()} />
          ) : q.isError ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : q.hasNextPage ? (
            <Button
              testID="seller-products-more"
              title="Ver más productos"
              variant="secondary"
              full
              loading={q.isFetchingNextPage}
              onPress={() => q.fetchNextPage()}
            />
          ) : null}
          {rows.length > 6 ? (
            <Button
              variant="ghost"
              title="Volver al buscador"
              onPress={() => scroll.current?.scrollTo({ y: 0, animated: false })}
            />
          ) : null}
        </>
      )}
      <AdvancedPanel path="/vendedor/productos" />
    </SellerScroll>
  );
}

function SellerItem({ item: p, canEdit }: { item: SellerProduct; canEdit: boolean }) {
  const t = useTheme();
  const source = catalogImage([...p.product_images].sort((a, b) => a.sort - b.sort)[0]?.path);
  const [failed, fail] = useState<string>();
  const valid = source && failed !== source;
  const state = p.moderation_status;
  return (
    <Card testID={'seller-product-' + p.id} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View
          style={{
            width: 70,
            height: 70,
            borderRadius: 12,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: t.colors.surfaceSunken,
          }}
        >
          {valid ? (
            <Image
              accessibilityLabel=""
              source={{ uri: source }}
              onError={() => fail(source)}
              style={{ width: 70, height: 70 }}
              contentFit="contain"
              accessible={false}
            />
          ) : (
            <Icon name="image" color={t.colors.textMuted} size={26} />
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
          <Text variant="subtitle">{p.title}</Text>
          <Price usd={p.base_price_usd} size="sm" />
          <Text variant="bodySmall" color="textSecondary">
            {presentAvailability(p.availability).label}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1, minWidth: 112 }}>
          <Badge
            label={MODERATION_LABEL[state] ?? 'Estado sin informar'}
            tone={
              state === 'published' ? 'success' : state === 'suspended' || state === 'rejected' ? 'danger' : 'warning'
            }
          />
          {!valid ? <Badge label={source ? 'Foto no disponible' : 'Sin foto'} tone="warning" /> : null}
          {p.is_demo && !isPrivateCatalogPresentation ? <Badge label="Demo" /> : null}
        </View>
        {canEdit ? (
          <Button
            testID={'seller-edit-' + p.id}
            title="Editar"
            accessibilityLabel={'Editar ' + p.title}
            variant="secondary"
            onPress={() => router.push({ pathname: '/my-store/product', params: { id: p.id } })}
          />
        ) : null}
      </View>
      {p.moderation_note ? (
        <Text variant="bodySmall" color="textSecondary">
          {p.moderation_note}
        </Text>
      ) : null}
    </Card>
  );
}
