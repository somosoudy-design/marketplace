import type { OrderItem, ProductDetail } from '@kora/api';
import { optionPreviousPrice } from '@/lib/option-price';
import { describeDispatchStage, formatOfferPrice, presentAvailability, stockHint, photoChoiceNotice, resolveProductSelection, productColorSummaries, variantSwatchLabel, offeredAtQuantity, productBasePreview, presentServerSchedule, paymentPlanTitle, withPlan, quantityControlState, variantAttributeLabel, variantDisplayTitle, presentOfferAvailability, sourceDescriptionSections } from '@kora/core';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, FlatList, Platform, StatusBar, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductRail } from '@/components/catalog/ProductGrid';
import { ProductFavorite } from '@/components/catalog/ProductFavorite';
import { ProductImage } from '@/components/catalog/ProductImage';
import { ExhibitionNotice } from '@/components/catalog/ExhibitionNotice';
import { ExhibitionPhotoCredit } from '@/components/catalog/ExhibitionPhotoCredit';
import { StoreChip } from '@/components/catalog/StoreCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { ShareLinkSheet } from '@/components/ui/ShareLinkSheet';
import { Card, Divider, SectionHeader, Stepper } from '@/components/ui/Layout';
import { Price } from '@/components/ui/Price';
import { ScalePressable } from '@/components/ui/Pressable';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState, OfflineState, waitingForNetwork } from '@/components/ui/States';
import { BottomBar, CollapsingHeader, useScrollY } from '@/components/ui/Bars';
import { RatingInline, RatingSummary, ReviewItem } from '@/components/reviews/Reviews';
import { ReviewSheet } from '@/components/reviews/ReviewSheet';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import { ImpressionScope, TrackedSection, useViewportTracking } from '@/lib/impressions';
import { productLink } from '@/lib/links';
import { isPrivateCatalogPresentation } from '@/lib/catalog-exhibition';
import { commercialCatalogText } from '@/lib/catalog-exhibition-policy';
import { haptics } from '@/lib/haptics';
import { useAddToCart, usePaymentMethods } from '@/lib/hooks';
import { api } from '@/lib/supabase';
import { useCommercialProduct } from '@/lib/catalog-selection';
import { reviewedGeneralProductImages } from '@/lib/selection-media';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/lib/query';
import { useTheme } from '@/theme';
import { ScreenErrorBoundary } from '@/components/ErrorBoundary';

export const ErrorBoundary = ScreenErrorBoundary;

const MAX_W = 760;

export default function ProductScreen() {
  const { user } = useAuth();
  const { id, variant: requestedVariant } = useLocalSearchParams<{ id: string; variant?: string }>();
  const q = useCommercialProduct(id);
  const t = useTheme();
  const insets = useSafeAreaInsets();
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const entry = StatusBar.pushStackEntry({ barStyle: t.scheme === 'dark' ? 'light-content' : 'dark-content' });
    return () => StatusBar.popStackEntry(entry);
  }, [t.scheme]));

  useEffect(() => {
    if (id) void api.catalog.track('view', { productId: id });
  }, [id]);

  if (q.isLoading) return <ProductSkeleton />;
  if (waitingForNetwork(q)) return <View style={{ flex: 1, paddingTop: insets.top + 60, backgroundColor: t.colors.background }}><BackButton /><OfflineState /></View>;
  if (q.isError) return <View style={{ flex: 1, paddingTop: insets.top + 60, backgroundColor: t.colors.background }}><BackButton /><ErrorState error={q.error} onRetry={() => q.refetch()} /></View>;
  if (!q.data) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top + 60, backgroundColor: t.colors.background }}>
        <BackButton />
        <EmptyState icon="package" title="Este producto ya no está publicado" body="Puede estar en revisión o haber sido retirado por la tienda." action="Ver catálogo" onAction={() => router.navigate('/explore')} />
      </View>
    );
  }
  return <ProductView key={`${q.data.id}:${user?.id ?? 'guest'}`} product={q.data} requestedVariant={typeof requestedVariant === 'string' ? requestedVariant : undefined} />;
}

function BackButton({ inline }: { inline?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <IconButton
      testID="product-back"
      icon="chevron-left"
      label="Volver"
      tone="glass"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={inline ? undefined : { position: 'absolute', left: 16, top: insets.top + 8, zIndex: 10 }}
    />
  );
}

function ProductView({ product: p, requestedVariant }: { product: ProductDetail; requestedVariant?: string }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const qc = useQueryClient();
  const methods = usePaymentMethods();
  const addToCart = useAddToCart();
  const selectedVariantId = requestedVariant ?? resolveProductSelection(p).selectedVariantId;
  const selection = resolveProductSelection(p, selectedVariantId);
  const variant = p.variants.find(v => v.id === selection.selectedVariantId);
  const colors = productColorSummaries(p.variants);
  // A one-to-one colour option is already present in the priced variant selector.
  const colorGroups = colors.length > 1 && colors.some(c => c.variant_ids.length > 1);
  const selectedColor = colors.find(c => c.variant_ids.includes(variant?.id ?? ''))?.value;
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [barHeight, setBarHeight] = useState(120);
  // what this screen last put in the cart (variant and quantity), so "Comprar" after "Agregar" doesn't add it twice
  const [inCart, setInCart] = useState<string | null>(null);
  const [pending, setPending] = useState<'add' | 'buy' | null>(null);
  const submitting = useRef(false);
  const [page, setPage] = useState(0);
  const selectVariant = (id: string) => { router.setParams({ variant: id }); setPage(0); setAdded(false); addToCart.reset(); };
  const [failedImageSources, setFailedImageSources] = useState<Set<string>>(() => new Set());
  const imageFailed = (key: string) => setFailedImageSources((old) => old.has(key) ? old : new Set([...old, key]));
  const imageLoaded = (key: string) => setFailedImageSources((old) => { if (!old.has(key)) return old; const next = new Set(old); next.delete(key); return next; });
  const availability = presentAvailability(p.availability);
  const imageWidth = Math.min(width, MAX_W);
  const maxQty = selection.maxQuantity;
  const quantity = quantityControlState(qty, maxQty, true, pending !== null);
  const lead = describeDispatchStage(p.availability, p.lead_min_days, p.lead_max_days);
  const hint = stockHint(variant ? variant.stock : null, p.availability);
  // An assigned gallery never falls through to another colour's general photographs.
  const assignedIds = new Set((p.variant_image_links ?? []).map(link => link.image_id));
  const assignedImages = p.images.filter(image => image.id && assignedIds.has(image.id));
  const generalImages = reviewedGeneralProductImages(p, assignedImages);
  const selectedImages = !variant ? [] : selection.mediaState === 'assigned' ? selection.gallery : selection.mediaState === 'unclassified' ? generalImages : [];
  const choicePhotoNotice = photoChoiceNotice({ selectedVariantId: variant?.id, variants: p.variants, mediaState: selection.mediaState, imagePath: selectedImages[0]?.path });
  const images = selectedImages.length ? selectedImages : [{ path: '', alt: 'Imagen no disponible' }];
  const galleryIdentity = `${selection.selectedVariantId ?? 'missing'}:${selectedImages.map(i => i.path).join('|')}`;
  const [galleryAnchor, setGalleryAnchor] = useState(galleryIdentity);
  if (galleryAnchor !== galleryIdentity) { setGalleryAnchor(galleryIdentity); setPage(0); }

  const description = commercialCatalogText(isPrivateCatalogPresentation, p.description, p.is_demo);
  const variantSoldOut = !!variant && variant.stock != null && variant.stock <= 0;
  // "Disponible" is the normal case and goes unsaid; anything else (agotado, por encargo, en camino) is shown
  const statusKey = !variant || !variant.active ? 'unavailable' : variantSoldOut ? 'sold_out' : p.availability;
  const status = presentOfferAvailability(p.availability, variant?.stock, !variant?.active ? 'unavailable' : null);
  const optionLabel = useMemo(() => variantAttributeLabel(p.option_names, p.variants), [p.option_names, p.variants]);
  // options with different prices say theirs, so nobody has to tap each one to compare
  const variantPrices = new Set(p.variants.map((v) => String(v.price_usd))).size > 1;
  const canBuy = selection.canBuy;
  const paymentOffer = p.installment_options?.find(offer => offer.variant_id === variant?.id && offer.basis === 'products_only_excludes_shipping');
  const threePayments = offeredAtQuantity(paymentOffer?.plans, qty).find(option => option.code === 'three_parts');
  const offeredPreview = canBuy && quantity.valid && paymentOffer && threePayments && qty <= paymentOffer.max_quantity
    ? productBasePreview(paymentOffer.unit_price_usd, qty, threePayments) : null;
  const basePreview = offeredPreview?.schedule.length === 3 ? offeredPreview : null;
  const previewSchedule = basePreview ? presentServerSchedule(basePreview.schedule) : null;
  const [moreText, setMoreText] = useState(false);
  const longText = (description?.length ?? 0) > LONG_DESCRIPTION;
  // related products count as recommendations: impressions when the rail is on screen, clicks on its cards
  const tracking = useViewportTracking();
  const scroll = useScrollY(tracking.onWindow);
  // Square, bounded gallery: the buyer reaches name, price and variants without losing the object.
  const heroHeight = Math.min(imageWidth, 460);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const infoY = useRef(0);
  const selectionY = useRef(0);
  const selectionHeading = useRef<View>(null);
  const reviewsY = useRef(0);
  const reduced = useReducedMotion();
  const editSelection = () => {
    scrollRef.current?.scrollTo({ y: Math.max(0, infoY.current + selectionY.current - 68), animated: !reduced });
    requestAnimationFrame(() => {
      if (Platform.OS === 'web') {
        (selectionHeading.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
      } else if (Platform.OS === 'android' && selectionHeading.current) {
        const tag = findNodeHandle(selectionHeading.current);
        if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
      }
    });
  };

  // a different variant starts again from one unit
  const [qtyVariant, setQtyVariant] = useState(variant?.id);
  if (qtyVariant !== variant?.id) {
    setQtyVariant(variant?.id);
    setQty(1);
  }

  const toggleAlert = async () => {
    if (!user) return router.push('/sign-in');
    await api.account.setStockAlert(user.id, p.id, !p.alert_requested);
    haptics.success();
    qc.invalidateQueries({ queryKey: qk.product(p.id) });
  };

  // "Agregar" keeps the buyer here with a link to the cart; "Comprar" adds and opens the cart to pay
  const add = (buy: boolean, preferredPlan?: string) => {
    if (!variant || !selection.canBuy || !quantity.valid || submitting.current) return;
    const key = `${variant.id}:${qty}`;
    const target = withPlan('/cart', preferredPlan) as Href;
    if (buy && inCart === key) return router.navigate(target);
    submitting.current = true;
    setPending(buy ? 'buy' : 'add');
    addToCart.mutate(
      { product: p, variant, quantity: qty },
      {
        onSuccess: () => {
          haptics.success();
          setInCart(key);
          if (buy) return router.navigate(target);
          setAdded(true);
          setTimeout(() => setAdded(false), 4000);
        },
        onError: () => haptics.warning(),
        onSettled: () => { submitting.current = false; setPending(null); },
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ImpressionScope tracking={tracking} enabled={!!user}>
        <Animated.ScrollView ref={scrollRef} testID="product-scroll" style={{ marginTop: Platform.OS === 'android' ? insets.top : 0 }} onScroll={scroll.onScroll} onLayout={tracking.onLayout} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: barHeight + 24 }} showsVerticalScrollIndicator={false}>
          {/* gallery */}
          <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
            <FlatList
              key={galleryIdentity}
              testID="product-gallery"
              {...(Platform.OS === 'web' ? { role: 'region' as const, 'aria-label': 'Fotos del producto', tabIndex: 0 as const } : {})}
              horizontal
              pagingEnabled
              data={images}
              extraData={variant?.id}
              keyExtractor={(img, i) => `${img.path}-${i}`}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / imageWidth))}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / imageWidth))}
              renderItem={({ item, index }) => (
                <ProductImage loadedTestID={index === 0 ? "product-photo-loaded" : undefined} productId={p.id} variantId={variant?.id} productIsDemo={false} path={item.path} tone={p.tone} alt={item.alt ?? p.title} radius={0} fit="contain" aspect={imageWidth / heroHeight} style={{ width: imageWidth }} priority={index === 0 ? 'high' : 'normal'} showUnavailableLabel onExhibitionError={imageFailed} onExhibitionLoad={imageLoaded} />
              )}
            />
            {images.length > 1 ? (
              <View testID="product-gallery-page" pointerEvents="none" accessible accessibilityLabel={`Foto ${page + 1} de ${images.length}`} {...(Platform.OS === 'web' ? { role: 'status' as const } : {})} style={{ position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(28,25,40,0.82)' }}>
                {images.map((_, i) => <View key={i} style={{ width: i === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? '#FFFFFF' : 'rgba(255,255,255,0.72)' }} />)}
              </View>
            ) : null}
          </View>

          {choicePhotoNotice ? <Text testID="product-general-photos" variant="caption" color="textSecondary" style={{ paddingHorizontal: 20, paddingTop: 8 }}>{choicePhotoNotice}</Text> : !selectedImages.length ? <Text testID="product-no-variant-photos" variant="caption" color="textSecondary" style={{ paddingHorizontal: 20, paddingTop: 8 }}>Aún no hay fotos de esta opción.</Text> : null}


          <View style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20, gap: 20, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }} onLayout={(event) => { infoY.current = event.nativeEvent.layout.y; }}>
            {/* name and one price right under the photo; what each payment method costs shows when the buyer picks it */}
            <View style={{ gap: 12 }}>
              <ExhibitionNotice explain />
              <View style={{ gap: 4 }}>
                {p.brand_name ? <Text variant="overline" color="textMuted" testID="product-brand">{p.brand_name}</Text> : null}
                <Text variant="displayM" style={{ fontSize: 23, lineHeight: 29 }} testID="product-title">{p.title}</Text>
                {p.subtitle ? <Text color="textSecondary">{p.subtitle}</Text> : null}
              </View>
              <RatingInline avg={p.rating_avg} count={p.rating_count} onPress={() => scrollRef.current?.scrollTo({ y: reviewsY.current - 80, animated: !reduced })} />
              {/* re-keyed so a variant with another price fades in instead of snapping */}
              <Animated.View key={String(variant?.price_usd ?? p.price_usd)} entering={reduced ? undefined : FadeIn.duration(200)}>
                {variant ? <Price usd={variant.price_usd} compareAt={optionPreviousPrice(p, variant, p.variants.length)} size="lg" muted={!canBuy} /> : <Text testID="product-option-unavailable" variant="subtitle" color="textSecondary">Opción no disponible</Text>}
              </Animated.View>
              <Text testID="product-condition" variant="bodySmall" color="textSecondary">{selection.conditionLabel ?? 'Condición sin especificar'}</Text>
              {variant && 'sku' in variant && typeof variant.sku === 'string' && variant.sku ? <Text testID="product-sku" variant="caption" color="textSecondary">SKU: {variant.sku}</Text> : null}
              {!variant ? <Text testID="product-missing-variant" variant="bodySmall" color="warning">La opción seleccionada ya no está disponible. Elige otra opción para continuar.</Text> : null}
              {statusKey !== 'available' || hint || lead ? (
                <View testID="product-status" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {/* sold out reads at a glance: a solid badge over a greyed price */}
                  {statusKey !== 'available' ? <Badge label={status.label} tone={status.tone} solid={!status.purchasable} /> : null}
                  {status.purchasable && lead ? <Text variant="caption" color="textSecondary" style={{ flexShrink: 1 }}>{lead}</Text> : null}
                  {hint ? <Text variant="caption" color="warning">{hint}</Text> : null}
                </View>
              ) : null}
              {p.is_demo && !isPrivateCatalogPresentation ? (
                <View testID="product-demo" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: t.radii.sm, backgroundColor: t.colors.warningSoft }}>
                  <Icon name="info" size={14} color={t.colors.warning} />
                  <Text variant="caption" color="textSecondary" style={{ flexShrink: 1 }}>Producto de demostración: foto y precio de ejemplo, no es una oferta real.</Text>
                </View>
              ) : null}
            </View>

            {/* One selection, shared with the persistent purchase summary. */}
            {p.variants.length > 1 || canBuy || (!!variant && qty > 1) ? <View testID="product-selection" style={{ gap: 14, paddingTop: 16, paddingBottom: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.colors.border }} onLayout={(event) => { selectionY.current = event.nativeEvent.layout.y; }}>
              <View ref={selectionHeading} testID="product-selection-heading" accessible accessibilityRole="header" accessibilityLabel="Tu selección" {...(Platform.OS === 'web' ? { tabIndex: -1 as const } : {})}>
                <Text variant="subtitle">Tu selección</Text>
              </View>
              {colors.length && p.variants.length === 1 && selectedColor ?
                <Text variant="label" color="textSecondary" testID="product-colors">Color · {selectedColor}</Text>
              : colorGroups ? <View testID="product-colors" style={{ gap: 8 }}><Text variant="label" color="textSecondary">Color: {selectedColor ?? 'Elige una opción'}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{colors.map(c => <Chip key={c.value} testID={`product-color-${c.value}`} swatch={c.value} wrap label={`${c.value}${!c.available_variant_ids.length ? ' · agotado' : ''}`} selected={selectedColor === c.value} disabled={pending !== null} onPress={() => selectVariant(c.available_variant_ids[0] ?? c.variant_ids[0]!)} />)}</View></View> : null}
              {p.variants.length > 1 ? <View style={{ gap: 10 }}>
                <Text variant="label" color="textSecondary">{optionLabel}: <Text variant="label">{variantDisplayTitle(variant?.title, variant?.options)}</Text></Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {p.variants.map((v) => {
                    const out = !v.active || (v.stock != null && v.stock <= 0);
                    const label = `${variantDisplayTitle(v.title, v.options) ?? 'Opción'}${variantPrices ? ` · ${formatOfferPrice(v.price_usd)}` : ''}${out ? ' · agotado' : ''}`;
                    return <Chip key={v.id} testID={`variant-${variantDisplayTitle(v.title, v.options) ?? 'Opción'}`} swatch={variantSwatchLabel(v)} label={label} selected={variant?.id === v.id} wrap disabled={pending !== null} onPress={() => selectVariant(v.id)} />;
                  })}
                </View>
              </View> : null}

            {canBuy || (!!variant && qty > 1) ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text variant="label" color="textSecondary">Cantidad</Text>
                <Stepper value={qty} max={maxQty} disabled={pending !== null} onChange={(value) => { setQty(value); setAdded(false); }} />
              </View>
            ) : null}
            </View> : null}

            {basePreview && previewSchedule && threePayments ? <Card testID="product-installment-options" style={{ gap: 10 }}>
              <Text variant="subtitle">{paymentPlanTitle(threePayments)}</Text>
              {previewSchedule.distribution ? <Text variant="bodySmall" color="textSecondary">{previewSchedule.distribution}</Text> : null}
              {previewSchedule.rows.map(({ item, label, due }) => <View key={item.seq} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                <Text variant="bodySmall" color="textSecondary" style={{ flexShrink: 1 }}>{label} · {due}</Text>
                <Text variant="label" tabular>{formatOfferPrice(item.amount_usd)}</Text>
              </View>)}
              <Text variant="caption" color="textMuted">{basePreview.label}</Text>
              <Button testID="product-installments-buy" title="Comprar en 3 pagos" full loading={pending === 'buy'} disabled={pending === 'add'} onPress={() => add(true, threePayments.code)} />
            </Card> : null}

            <View testID="product-store">
              <StoreChip store={{ ...p.store, tagline: null, cover_path: null }} overline="Vendido por" />
            </View>

            {/* delivery, protection and payment in one card, below what the buyer decides on */}
            <Card style={{ gap: 14 }}>
              <InfoRow icon="truck" title="Despacho y entrega" lead={lead ?? undefined} body={p.store.shipping_info ?? 'Verás las opciones, el plazo de llegada y el costo según tu dirección antes de pagar.'} />
              {p.availability === 'on_order' ? <InfoRow icon="wallet" title="Por encargo" body="Antes de confirmar verás los planes de pago disponibles para tu compra y el plazo estimado de llegada." /> : null}
              <InfoRow icon="shield-check" title="Compra protegida" body="Si algo no llega como esperabas, abre un reclamo desde tu pedido." />
              {methods.data?.length ? <InfoRow icon="banknote" title="Pagos" body={`${methods.data.map((m) => m.name).join(', ')}. Cada método muestra su monto exacto al pagar.`} /> : null}
            </Card>

            {p.highlights?.length ? (
              <View style={{ gap: 10 }}>
                <Text variant="title">Características</Text>
                {p.highlights.map((h) => (
                  <View key={h} style={{ flexDirection: 'row', gap: 10 }}>
                    <Icon name="check" size={18} color={t.colors.brand} strokeWidth={2.2} />
                    <Text style={{ flex: 1 }}>{h}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {description ? (
              <View style={{ gap: 8 }}>
                <Text variant="title">Descripción</Text>
                {longText && !moreText ? (
                  <Text color="textSecondary" style={{ lineHeight: 24 }} numberOfLines={5} testID="product-description">{description}</Text>
                ) : (
                  <View testID="product-description" style={{ gap: 14 }}>
                    {sourceDescriptionSections(description).map((section, index) => <View key={index} style={{ gap: 6 }}>
                      {section.heading ? <Text variant="subtitle" accessibilityRole="header">{section.heading}</Text> : null}
                      <Text color="textSecondary" style={{ lineHeight: 24 }}>{section.lines.join('\n')}</Text>
                    </View>)}
                  </View>
                )}
                {longText ? (
                  <ScalePressable accessibilityRole="button" accessibilityState={{ expanded: moreText }} hitSlop={8} onPress={() => setMoreText((v) => !v)} style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
                    <Text variant="label" color="brand">{moreText ? 'Ver menos' : 'Ver más'}</Text>
                  </ScalePressable>
                ) : null}
              </View>
            ) : null}
            <ExhibitionPhotoCredit productId={p.id} variantId={variant?.id} path={images[page]?.path} isDemo={false} failedSources={failedImageSources} />
          </View>

          <View onLayout={(e) => (reviewsY.current = e.nativeEvent.layout.y)} style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
            <ProductReviewsSection product={p} />
          </View>

          {p.related.length ? (
            <TrackedSection slot="related" ids={p.related.map((r) => r.id)} visible={2} testID="product-related">
              <View style={{ paddingTop: 10 }}>
                <SectionHeader overline="También te puede gustar" title="Relacionados" />
                <ProductRail products={p.related} slot="related" />
              </View>
            </TrackedSection>
          ) : null}
        </Animated.ScrollView>
      </ImpressionScope>

      <ShareLinkSheet visible={sharing} title="Compartir producto" name={p.title} link={productLink(p.slug)} onClose={() => setSharing(false)} testID="product-share" />
      <CollapsingHeader
        y={scroll.y}
        threshold={heroHeight}
        title={p.title}
        left={<BackButton inline />}
        right={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <IconButton testID="product-share" icon="share-2" label="Compartir" tone="glass" onPress={() => setSharing(true)} />
            <ProductFavorite id={p.id} slug={p.slug} onPhoto testID="product-favorite" />
          </View>
        }
      />

      {/* sticky purchase bar */}
      <BottomBar testID="product-purchase-bar" maxWidth={MAX_W} onHeightChange={setBarHeight}>
          {canBuy && variant && !added ? <ScalePressable testID="product-selection-summary" accessibilityRole="button" accessibilityLabel={`Editar selección: ${p.variants.length > 1 ? `${variantDisplayTitle(variant.title, variant.options) ?? ''}, ` : ''}${qty} ${qty === 1 ? 'unidad' : 'unidades'}. ${formatOfferPrice(variant.price_usd)} por unidad`} disabled={pending !== null} onPress={editSelection} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="label" testID="product-selected-summary">{p.variants.length > 1 ? `${variantDisplayTitle(variant.title, variant.options) ?? ''} · ` : ''}{qty} {qty === 1 ? 'unidad' : 'unidades'}</Text>
              <Text variant="caption" color="brand">Editar selección</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text variant="subtitle" tabular testID="product-selected-price">{formatOfferPrice(variant.price_usd)}</Text>
              <Text variant="caption" color="textSecondary">por unidad</Text>
            </View>
            <Icon name="arrow-up" size={18} color={t.colors.brand} />
          </ScalePressable> : null}
          {added ? (
            <Animated.View entering={reduced ? undefined : FadeInDown.duration(220)} exiting={reduced ? undefined : FadeOut.duration(160)}>
              <ScalePressable testID="added-to-cart" accessibilityRole="link" onPress={() => router.navigate('/cart')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLiveRegion="polite">
                <View style={{ width: 36, height: 45, borderRadius: 8, overflow: 'hidden' }}>
                  <ProductImage productId={p.id} variantId={variant?.id} productIsDemo={false} path={selectedImages[0]?.path ?? null} tone={p.tone} radius={8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="label" color="success">Agregado al carrito</Text>
                  <Text variant="caption" color="textMuted" numberOfLines={1}>{qty > 1 ? `${qty} × ` : ''}{p.title}{variant && p.variants.length > 1 ? ` · ${variantDisplayTitle(variant.title, variant.options) ?? ''}` : ''}</Text>
                </View>
                <Text variant="label" color="brand">Ver carrito</Text>
                <Icon name="chevron-right" size={16} color={t.colors.brand} />
              </ScalePressable>
            </Animated.View>
          ) : null}
          {canBuy && !quantity.valid ? <Text testID="product-quantity-issue" variant="caption" color="danger" accessibilityLiveRegion="polite">Ahora puedes pedir hasta {maxQty} {maxQty === 1 ? 'unidad' : 'unidades'}. Ajusta la cantidad para continuar.</Text> : null}
          {addToCart.error ? <Text variant="caption" color="danger">{(addToCart.error as Error).message}</Text> : null}
          {canBuy ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button testID="product-add" size="lg" variant="secondary" icon="shopping-bag" title="Agregar" accessibilityLabel="Agregar al carrito" loading={pending === 'add'} disabled={pending === 'buy' || !quantity.valid} onPress={() => add(false)} style={{ flex: 1 }} />
              <Button testID="product-cta" size="lg" title={availability.action} loading={pending === 'buy'} disabled={pending === 'add' || !quantity.valid} onPress={() => add(true)} style={{ flex: 1.3 }} />
            </View>
          ) : (
            <Button testID="product-cta" size="lg" full variant="secondary" icon="bell" title={p.alert_requested ? 'Te avisaremos · Cancelar aviso' : 'Avisarme cuando vuelva'} onPress={toggleAlert} />
          )}
      </BottomBar>
    </View>
  );
}

const REVIEWS_PAGE = 5;
/** Longer descriptions start folded at five lines, behind "Ver más". */
const LONG_DESCRIPTION = 280;

/**
 * Verified reviews, always present so a buyer sees at a glance whether anyone has rated it yet. A buyer with a
 * delivered, unrated purchase of this product can rate it right here (the same sheet as the order screen).
 */
function ProductReviewsSection({ product: p }: { product: ProductDetail }) {
  const { user } = useAuth();
  const q = useInfiniteQuery({
    queryKey: qk.reviews(p.id),
    initialPageParam: 0,
    queryFn: ({ pageParam }) => api.catalog.reviews(p.id, REVIEWS_PAGE, pageParam),
    getNextPageParam: (last, all) => (last.items.length < REVIEWS_PAGE ? undefined : all.length * REVIEWS_PAGE),
  });
  const mine = useQuery({
    queryKey: qk.reviewable(p.id),
    enabled: !!user,
    queryFn: async () => {
      const items = await api.reviews.deliveredItems(user!.id, p.id);
      return { items, reviews: await api.reviews.mine(items.map((i) => i.id)) };
    },
  });
  const [rating, setRating] = useState<OrderItem | null>(null);
  const toRate = mine.data?.items.find((i) => !mine.data!.reviews.some((r) => r.order_item_id === i.id));
  const summary = q.data?.pages[0]?.summary;
  const items = q.data?.pages.flatMap((pg) => pg.items) ?? [];
  if (q.isLoading) return <Skeleton height={120} />;
  return (
    <View style={{ gap: 16 }} testID="product-reviews">
      <View style={{ gap: 2 }}>
        <Text variant="title">Opiniones</Text>
        <Text variant="caption" color="textMuted">Solo opinan quienes compraron y recibieron este producto.</Text>
      </View>
      {summary?.count ? (
        <RatingSummary summary={summary} />
      ) : (
        <Text testID="product-reviews-empty" variant="bodySmall" color="textSecondary">Aún no hay opiniones de este producto.</Text>
      )}
      {toRate ? <Button testID="product-rate" title="Calificar tu compra" icon="star" variant="secondary" onPress={() => setRating(toRate)} /> : null}
      {items.map((r) => (
        <View key={r.id} style={{ gap: 16 }}>
          <Divider />
          <ReviewItem review={r} storeName={p.store.name} />
        </View>
      ))}
      {q.hasNextPage ? (
        <Button title="Ver más opiniones" variant="secondary" loading={q.isFetchingNextPage} onPress={() => q.fetchNextPage()} />
      ) : null}
      <ReviewSheet key={rating?.id ?? 'none'} item={rating} orderId={rating?.order_id ?? ''} onClose={() => setRating(null)} />
    </View>
  );
}

function InfoRow({ icon, title, lead, body }: { icon: 'truck' | 'wallet' | 'shield-check' | 'banknote'; title: string; lead?: string; body: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Icon name={icon} size={20} color={colors.brand} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label">{title}</Text>
        {lead ? <Text variant="bodySmall" testID="product-lead">{lead}</Text> : null}
        <Text variant="bodySmall" color="textSecondary">{body}</Text>
      </View>
    </View>
  );
}

function ProductSkeleton() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const w = Math.min(width, MAX_W);
  return (
    <View style={{ flex: 1, paddingTop: Platform.OS === 'android' ? insets.top : 0, backgroundColor: t.colors.background, alignItems: 'center' }}>
      <BackButton />
      <Skeleton width={w} height={Math.min(w, 460)} radius={0} />
      <View style={{ width: w, padding: 20, gap: 12 }}>
        <Skeleton width="40%" height={14} />
        <Skeleton width="85%" height={24} />
        <Skeleton width="30%" height={28} />
      </View>
    </View>
  );
}
