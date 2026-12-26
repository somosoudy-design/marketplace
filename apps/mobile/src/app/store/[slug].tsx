import { commercialCatalogText } from '@/lib/catalog-exhibition-policy';
import { isPrivateCatalogPresentation } from '@/lib/catalog-exhibition';
import type { StoreProfile } from '@kora/api';
import { resolvePublicStore } from '@kora/core';
import { storeAccents } from '@kora/design-tokens';
import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Share, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Catalog } from '@/components/catalog/Catalog';
import { MAX_CONTENT } from '@/components/catalog/ProductGrid';
import { StoreBadge, storeTier } from '@/components/catalog/StoreBadge';
import { StoreLogo, StoreInitials } from '@/components/catalog/StoreLogo';
import { RatingInline, ReviewItem } from '@/components/reviews/Reviews';
import { CollapsingHeader, useScrollY } from '@/components/ui/Bars';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Divider, ListRow } from '@/components/ui/Layout';
import { ScalePressable } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { brand } from '@/lib/brand';
import { monthYear } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { appOnlyLinks, storeLink } from '@/lib/links';
import { qk } from '@/lib/query';
import { api, storeImage } from '@/lib/supabase';
import { useSellerAccess } from '@/lib/seller';
import { panelOrigin } from '@/lib/panel-url';
import * as WebBrowser from 'expo-web-browser';
import { useTheme } from '@/theme';
import { ScreenErrorBoundary } from '@/components/ErrorBoundary';

export const ErrorBoundary = ScreenErrorBoundary;

const POLICY_LABEL: Record<string, string> = { returns: 'Devoluciones', warranty: 'Garantía', shipping: 'Envíos', invoices: 'Facturación', response_time: 'Tiempo de respuesta' };

export default function StoreScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const q = useQuery({ queryKey: qk.store(slug), queryFn: () => resolvePublicStore(slug, api.catalog.storeProfile) });
  const s = q.data;
  const scroll = useScrollY();
  const coverHeight = s?.cover_path ? Math.min(width, MAX_CONTENT) * (9 / 16) : insets.top + 110;
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (s?.id) void api.catalog.track('store_view', { storeId: s.id });
  }, [s?.id]);

  const back = <IconButton testID="store-back" icon="chevron-left" label="Volver" tone="glass" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;

  if (q.isError || (q.isSuccess && !s)) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 64, backgroundColor: t.colors.background }}>
        <View style={{ position: 'absolute', left: 16, top: insets.top + 8 }}>{back}</View>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <EmptyState icon="store" title="Esta tienda no está disponible" body="Puede estar en revisión o suspendida temporalmente." action="Explorar otras tiendas" onAction={() => router.navigate('/explore')} />
        )}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Catalog
        key={s?.slug ?? slug}
        testID="store-catalog"
        initial={{ store: s?.slug ?? slug }}
        locked={['store']}
        header={<StoreHeader store={s} coverHeight={coverHeight} />}
        showSearch
        searchPlaceholder={s ? `Buscar en ${s.name}` : 'Buscar en esta tienda'}
        categorySlugs={s?.categories.map((c) => c.slug) ?? []}
        onScroll={scroll.onScroll}
      />
      <CollapsingHeader
        y={scroll.y}
        threshold={coverHeight}
        title={s?.name}
        left={back}
        right={s ? <IconButton testID="store-share" icon="share-2" label="Compartir tienda" tone="glass" onPress={() => setSharing(true)} /> : undefined}
      />
      {s ? <ShareStoreSheet store={s} visible={sharing} onClose={() => setSharing(false)} /> : null}
    </View>
  );
}

function StoreHeader({ store: s, coverHeight }: { store: StoreProfile | null | undefined; coverHeight: number }) {
  const t = useTheme();
  const description = commercialCatalogText(isPrivateCatalogPresentation, s?.description, s?.is_demo);
  const access = useSellerAccess();
  const [panelError, setPanelError] = useState(false);
  const [info, setInfo] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const accent = s ? (storeAccents[s.accent as keyof typeof storeAccents] ?? t.colors.brand) : t.colors.surfaceSunken;
  const policies = Object.entries(s?.policies ?? {}).filter(([, v]) => !!v);

  return (
    <View style={{ marginBottom: 4 }}>
      <View style={{ height: coverHeight, backgroundColor: accent, overflow: 'hidden' }}>
        {s?.cover_path ? <Image source={{ uri: storeImage(s.cover_path) ?? undefined }} style={{ flex: 1 }} contentFit="cover" transition={160} /> : (
          <View pointerEvents="none" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', top: -34, right: -24, width: 210, height: 210, borderRadius: 105, borderWidth: 42, borderColor: 'rgba(255,255,255,0.12)' }} />
            <View style={{ position: 'absolute', top: -34, right: 108, width: 210, height: 210, borderRadius: 105, borderWidth: 42, borderColor: 'rgba(255,255,255,0.10)' }} />
          </View>
        )}
        {/* scrim so the overlapping logo and the back button always read over any cover */}
        <LinearGradient colors={['rgba(0,0,0,0.18)', 'transparent', 'transparent', t.colors.background]} locations={[0, 0.3, 0.7, 1]} style={{ position: 'absolute', inset: 0 }} />
      </View>

      <View style={{ paddingHorizontal: 16, marginTop: -40, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
          <View style={{ width: 80, height: 80, borderRadius: 24, backgroundColor: t.colors.surface, padding: 4, ...t.elevation.low }}>
            {s?.logo_path ? <StoreLogo id={s.id} path={s.logo_path} style={{ flex: 1, borderRadius: 20 }} /> : s ? <StoreInitials name={s.name} radius={20} /> : <Skeleton height={72} width={72} radius={20} />}
          </View>
        </View>

        {s ? (
          <>
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text variant="displayL" accessibilityRole="header" testID="store-name" style={{ flexShrink: 1 }}>{s.name}</Text>
                <StoreBadge tier={storeTier(s)} size={22} explain />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 10, rowGap: 6 }}>
                {s.rating_count > 0 ? <RatingInline avg={s.rating_avg} count={s.rating_count} /> : <Text variant="caption" color="textMuted">Aún sin opiniones</Text>}
                <Text variant="caption" color="textMuted">{s.product_count === 1 ? '1 producto' : `${s.product_count} productos`} · desde {monthYear(s.since)}</Text>
              </View>
            </View>

            {access.isSuccess && access.data.stores.some((store) => store.id === s.id) ? (
              <Button testID="store-manage" title="Administrar tienda" icon="settings" variant="secondary"
                onPress={() => router.push({ pathname: '/my-store/settings', params: { storeId: s.id } })} />
            ) : access.isSuccess && access.data.isAdmin && panelOrigin ? (
              <Button testID="store-manage" title="Administrar tienda" icon="settings" variant="secondary"
                onPress={async () => {
                  setPanelError(false);
                  try { await WebBrowser.openBrowserAsync(`${panelOrigin}/admin/tiendas/perfil?id=${encodeURIComponent(s.id)}`); }
                  catch { setPanelError(true); }
                }} />
            ) : null}
            {panelError ? <Text accessibilityRole="alert" color="danger">No pudimos abrir el panel. Intenta de nuevo.</Text> : null}
            {s.tagline ? <Text variant="subtitle" color="textSecondary">{s.tagline}</Text> : null}
            {description ? (
              <ScalePressable scaleTo={1} accessibilityRole="button" accessibilityLabel={expanded ? 'Mostrar menos' : 'Leer descripción completa'} onPress={() => setExpanded((v) => !v)}>
                <Text variant="bodySmall" color="textSecondary" numberOfLines={expanded ? undefined : 2}>{description}</Text>
                {!expanded && description.length > 110 ? <Text variant="label" color="brand" style={{ marginTop: 2 }}>Leer más</Text> : null}
              </ScalePressable>
            ) : null}

            <View style={{ borderRadius: t.radii.lg, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, overflow: 'hidden' }}>
              {s.shipping_info ? <ListRow icon="truck" title="Envíos" subtitle={s.shipping_info} /> : null}
              {s.shipping_info && policies.length ? <Divider inset={68} /> : null}
              {policies.length ? <ListRow testID="store-policies" icon="shield-check" title="Políticas de la tienda" subtitle={policies.map(([k]) => POLICY_LABEL[k] ?? k).join(', ')} onPress={() => setInfo(true)} /> : null}
            </View>

            {s.reviews.length ? (
              <View style={{ gap: 14, marginTop: 6 }}>
                <Text variant="title">Lo que dicen sus compradores</Text>
                {s.reviews.map((r, i) => (
                  <View key={r.id} style={{ gap: 14 }}>
                    {i > 0 ? <Divider /> : null}
                    <ReviewItem review={r} showProduct />
                  </View>
                ))}
              </View>
            ) : null}

            {s.is_demo && !isPrivateCatalogPresentation ? (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Icon name="info" size={15} color={t.colors.textMuted} />
                <Text variant="caption" color="textMuted" style={{ flex: 1 }}>Tienda de demostración: sus datos y productos son de prueba.</Text>
              </View>
            ) : null}
            <Text variant="title" style={{ marginTop: 10 }}>Productos</Text>
          </>
        ) : (
          <View style={{ gap: 10 }}>
            <Skeleton width="55%" height={28} />
            <Skeleton width="80%" />
            <Skeleton height={112} radius={t.radii.lg} />
          </View>
        )}
      </View>

      <Sheet visible={info} title="Políticas de la tienda" onClose={() => setInfo(false)} footer={<Button title="Entendido" variant="secondary" full onPress={() => setInfo(false)} />}>
        <View style={{ gap: 16 }}>
          {policies.map(([k, v]) => (
            <View key={k} style={{ gap: 4 }}>
              <Text variant="label">{POLICY_LABEL[k] ?? k}</Text>
              <Text color="textSecondary">{String(v)}</Text>
            </View>
          ))}
          <Text variant="caption" color="textMuted">Si un pedido no llega como esperabas, abre un reclamo desde el pedido. Si la tienda no lo resuelve, puedes escalarlo a {s?.kind === 'platform' ? 'nuestro equipo' : 'la plataforma'}.</Text>
        </View>
      </Sheet>
    </View>
  );
}

/**
 * The store's link, to send with the device's share menu (where there is one) or to copy. It opens this store's
 * catalog, never the home screen.
 */
function ShareStoreSheet({ store: s, visible, onClose }: { store: StoreProfile; visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const [copied, setCopied] = useState(false);
  const link = storeLink(s);
  const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

  const share = async () => {
    const message = `${s.name} en ${brand.name}: ${link}`;
    await Share.share(Platform.OS === 'ios' ? { url: link, message: s.name } : Platform.OS === 'web' ? { title: s.name, message, url: link } : { message }).catch(() => undefined);
    close();
  };
  // "Enlace copiado" stays until the sheet closes, so the confirmation can't be missed
  const copy = async () => {
    await Clipboard.setStringAsync(link);
    haptics.success();
    setCopied(true);
  };
  const close = () => {
    setCopied(false);
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      title="Compartir tienda"
      onClose={close}
      testID="store-share-sheet"
      footer={
        <>
          {canShare ? <Button testID="store-share-native" title="Compartir" icon="share-2" full onPress={share} /> : null}
          <Button testID="store-share-copy" title={copied ? 'Enlace copiado' : 'Copiar enlace'} icon={copied ? 'check' : 'copy'} variant="secondary" full onPress={copy} />
        </>
      }
    >
      <View style={{ gap: 8 }}>
        <View style={{ padding: 12, borderRadius: t.radii.md, backgroundColor: t.colors.surfaceSunken }}>
          <Text testID="store-share-link" variant="bodySmall" selectable numberOfLines={2}>{link}</Text>
        </View>
        {appOnlyLinks ? <Text variant="caption" color="textMuted">Abre {s.name} en la app {brand.name}.</Text> : null}
      </View>
    </Sheet>
  );
}
