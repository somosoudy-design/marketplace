import { canFeature, type CartLine, type DeliveryGroup } from '@kora/api';
import {
  convertFromUSD,
  describeDispatchStage,
  formatVES,
  formatOfferPrice,
  productConditionLabel,
  safePlanCode,
  withPlan,
  chooseOfferedPlan,
  paymentPlanTitle,
  paymentPlanDescription,
  variantDisplayTitle,
  presentOfferAvailability,
} from '@kora/core';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductImage } from '@/components/catalog/ProductImage';
import { AdditionCheck, useAdditionCheck } from '@/components/catalog/CartRecovery';
import { PendingCartMerge } from '@/components/catalog/PendingCartMerge';
import { ExhibitionNotice } from '@/components/catalog/ExhibitionNotice';
import { MAX_CONTENT, ProductRail } from '@/components/catalog/ProductGrid';
import { Badge } from '@/components/ui/Badge';
import { BottomBar, ChangingText } from '@/components/ui/Bars';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Card, Divider, SectionHeader, Stepper } from '@/components/ui/Layout';
import { ScalePressable } from '@/components/ui/Pressable';
import { Skeleton } from '@/components/ui/Skeleton';
import { Banner, ErrorState, OfflineState, waitingForNetwork } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { RadioRow } from '@/components/checkout/Rows';
import { useAuth } from '@/lib/auth';
import type { GuestLine } from '@/lib/guest-cart';
import { useCart, useGuestCartState, useHome, useRateStatus, useSetCartQuantity } from '@/lib/hooks';
import { ImpressionScope, TrackedSection, useViewportTracking } from '@/lib/impressions';
import { useTheme } from '@/theme';
import { authTarget } from '@/lib/auth-navigation';
import { useGuestCartCatalog } from '@/lib/catalog-selection';
import { guestCartOffer } from '@/lib/guest-cart-view';
import { useOnline } from '@/lib/query';

const ISSUE_TEXT: Record<string, string> = {
  sold_out: 'Se agotó. Quítalo para continuar.',
  unavailable: 'Ya no está disponible. Quítalo para continuar.',
  insufficient_stock: 'Quedan menos unidades. Ajusta la cantidad.',
  over_limit: 'Supera el máximo por pedido. Ajusta la cantidad.',
};

export default function CartScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ plan?: string | string[] }>();
  const requestedPlan = safePlanCode(params.plan);
  const header = (
    <View style={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: 12 }}>
      <Text variant="displayL">Carrito</Text>
      <ExhibitionNotice explain />
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      {user ? (
        <AccountCart key={user.id} buyerId={user.id} header={header} requestedPlan={requestedPlan} />
      ) : (
        <GuestCartView header={header} requestedPlan={requestedPlan} />
      )}
    </View>
  );
}

function AccountCart({
  buyerId,
  header: title,
  requestedPlan,
}: {
  buyerId: string;
  header: React.ReactNode;
  requestedPlan?: string;
}) {
  const additions = useAdditionCheck(buyerId);
  const { cartSyncError, cartSyncing } = useAuth();
  const t = useTheme();
  const cart = useCart();
  const online = useOnline();
  const setQty = useSetCartQuantity();
  const [removing, setRemoving] = useState<CartLine | null>(null);
  const [barHeight, setBarHeight] = useState(180);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await cart.refetch();
    } finally {
      setRefreshing(false);
    }
  };
  const s = cart.data;
  const needsReview = !!cartSyncError || !!additions.next || additions.unreadable;
  const header = (
    <>
      {title}
      <View style={{ paddingHorizontal: 16, marginBottom: needsReview || additions.notice ? 16 : 0 }}>
        <PendingCartMerge />
        {!cartSyncError && !cartSyncing ? <AdditionCheck state={additions} cart={s} /> : null}
      </View>
    </>
  );
  const selectedPlan = chooseOfferedPlan(requestedPlan, s?.plans ?? []);
  const [planNotice, setPlanNotice] = useState<string | null>(null);
  const plansFresh =
    online &&
    cart.isSuccess &&
    cart.fetchStatus !== 'paused' &&
    !cart.isFetching &&
    !cart.isError &&
    !setQty.isPending &&
    !additions.blocked &&
    !cartSyncing &&
    !cartSyncError;
  const nextPlanNotice =
    plansFresh && requestedPlan && selectedPlan.notice ? `${requestedPlan}:${selectedPlan.code ?? ''}` : '';
  const [seenPlanNotice, setSeenPlanNotice] = useState('');
  if (seenPlanNotice !== nextPlanNotice) {
    setSeenPlanNotice(nextPlanNotice);
    if (nextPlanNotice) setPlanNotice(selectedPlan.notice!);
  }
  useEffect(() => {
    if (plansFresh && requestedPlan && selectedPlan.notice && selectedPlan.code)
      router.setParams({ plan: selectedPlan.code });
  }, [plansFresh, requestedPlan, selectedPlan.code, selectedPlan.notice]);

  if (waitingForNetwork(cart))
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}>
        {header}
        <OfflineState />
      </ScrollView>
    );
  if (cart.isPending) {
    return (
      <View>
        {header}
        <View style={{ padding: 16, gap: 14 }}>
          {[0, 1].map((i) => (
            <Skeleton key={i} height={110} radius={t.radii.lg} />
          ))}
        </View>
      </View>
    );
  }
  if (cart.isError && !s?.line_count)
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}>
        {header}
        <ErrorState error={cart.error} onRetry={() => cart.refetch()} />
      </ScrollView>
    );
  if (!s || s.line_count === 0) {
    if (needsReview)
      return (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 36, maxWidth: MAX_CONTENT, width: '100%', alignSelf: 'center' }}
        >
          {header}
          <Button title="Seguir explorando" variant="ghost" onPress={() => router.push('/explore')} />
        </ScrollView>
      );
    return <EmptyCart header={header} body="Explora el catálogo y agrega lo que necesites." />;
  }
  const stale = !online || cart.fetchStatus === 'paused' || cart.isError;
  const solePlan =
    s.plans.length === 1 && s.plans[0]?.code === 'full' && selectedPlan.code === 'full' ? s.plans[0] : undefined;
  const groups = s.groups;
  const lines = groups.flatMap((group) => group.lines);
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <>
      <ScrollView
        testID="cart-scroll"
        contentContainerStyle={{
          paddingBottom: needsReview ? 32 : barHeight + 24,
          width: '100%',
          maxWidth: MAX_CONTENT,
          alignSelf: 'center',
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.colors.brand} />}
      >
        {header}
        <View style={{ paddingHorizontal: 16, gap: 16 }}>
          {stale ? (
            <View style={{ gap: 8 }}>
              <Banner
                tone="warning"
                icon="circle-alert"
                body={
                  !online
                    ? 'Sin conexión. Comprueba los productos al volver a conectarte.'
                    : 'Falta verificar las cantidades y los precios. Actualiza el carrito antes de continuar.'
                }
              />
              <Button
                title="Actualizar carrito"
                onPress={() => void refresh()}
                disabled={refreshing || !online}
                variant="secondary"
              />
            </View>
          ) : null}
          <Text variant="bodySmall" color="textSecondary" testID="cart-deliveries">
            {lines.length} {lines.length === 1 ? 'producto' : 'productos'} · {units}{' '}
            {units === 1 ? 'unidad' : 'unidades'}
            {groups.length > 1 ? ` · ${groups.length} entregas` : ''}
          </Text>
          {s.issues > 0 ? (
            <Banner
              tone="warning"
              icon="circle-alert"
              title="Revisa tu carrito"
              body="Algunos productos cambiaron. Ajusta las cantidades marcadas para continuar."
            />
          ) : null}
          <View
            testID="cart-products"
            style={{
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            {groups.map((g, i) => (
              <GroupCard
                key={g.key}
                group={g}
                index={i}
                total={groups.length}
                stale={stale}
                change={setQty}
                disabled={!plansFresh}
                onRemove={setRemoving}
                onQty={(variantId, quantity) => setQty.mutate({ variantId, quantity })}
              />
            ))}
          </View>
          <View testID="cart-payment-options" style={{ gap: 10 }}>
            {!solePlan && s.plans.length > 0 ? <Text variant="subtitle">Plan de pago</Text> : null}
            {planNotice || (plansFresh && selectedPlan.notice) ? (
              <Banner tone="info" body={planNotice ?? selectedPlan.notice!} />
            ) : null}
            {solePlan ? (
              <View testID="cart-single-plan" style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                <Icon name="credit-card" size={19} color={t.colors.textSecondary} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="label">{paymentPlanTitle(solePlan)}</Text>
                  {paymentPlanDescription(solePlan) ? (
                    <Text variant="caption" color="textSecondary">
                      {paymentPlanDescription(solePlan)}
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : s.plans.length > 0 ? (
              <Card padded={false}>
                {s.plans.map((option, index) => (
                  <View key={option.code}>
                    {index > 0 ? <Divider inset={16} /> : null}
                    <RadioRow
                      testID={`cart-plan-${option.code}`}
                      selected={selectedPlan.code === option.code}
                      title={paymentPlanTitle(option)}
                      subtitle={paymentPlanDescription(option)}
                      disabled={!plansFresh || s.issues > 0}
                      onPress={() => {
                        setPlanNotice(null);
                        router.setParams({ plan: option.code });
                      }}
                    />
                  </View>
                ))}
              </Card>
            ) : null}
            {!selectedPlan.code && !stale && !s.issues && !cartSyncError ? (
              s.plans.length === 0 ? (
                <View style={{ gap: 8 }}>
                  <Banner
                    tone="warning"
                    body="No hay planes de pago disponibles para estos productos. Actualiza el carrito o vuelve a intentarlo más tarde."
                  />
                  <Button
                    title="Actualizar carrito"
                    variant="secondary"
                    onPress={() => void refresh()}
                    disabled={!plansFresh || refreshing}
                  />
                </View>
              ) : (
                <Text variant="bodySmall" color="textSecondary">
                  Selecciona un plan para continuar.
                </Text>
              )
            ) : null}
          </View>
        </View>
      </ScrollView>
      {!needsReview ? (
        <CartFooter
          items={stale ? null : s.items_usd}
          showReference={plansFresh && !s.issues}
          note="Verás el envío y el total al elegir tu dirección."
          cta="Continuar"
          disabled={s.issues > 0 || !plansFresh || !selectedPlan.code}
          onPress={() => {
            if (!setQty.busy() && !s.issues && plansFresh && selectedPlan.code)
              router.push(withPlan('/checkout', selectedPlan.code) as Href);
          }}
          onHeightChange={setBarHeight}
        />
      ) : null}
      <ConfirmSheet
        visible={!!removing && lines.some((l) => l.variant_id === removing.variant_id)}
        resolved={stale || needsReview}
        testID="cart-remove-sheet"
        title="¿Quitar este producto?"
        body={removing?.title}
        confirm="Quitar producto"
        cancel={stale || needsReview ? 'Volver al carrito' : 'Conservar producto'}
        loading={setQty.isPending || (!stale && cart.isFetching)}
        error={
          setQty.error && setQty.variables?.quantity === 0 && setQty.variables?.variantId === removing?.variant_id
            ? stale
              ? 'No pudimos confirmar el cambio. Cierra este aviso y actualiza el carrito.'
              : 'No pudimos quitarlo. Sigue en tu carrito; intenta de nuevo.'
            : null
        }
        onClose={() => {
          setRemoving(null);
          setQty.reset();
        }}
        onConfirm={() =>
          removing &&
          plansFresh &&
          lines.some((l) => l.variant_id === removing.variant_id) &&
          setQty.mutate({ variantId: removing.variant_id, quantity: 0 }, { onSuccess: () => setRemoving(null) })
        }
      />
    </>
  );
}

type QuantityChange = ReturnType<typeof useSetCartQuantity>;
function GroupCard({
  group: g,
  index,
  total,
  onQty,
  onRemove,
  disabled,
  stale,
  change,
}: {
  group: DeliveryGroup;
  stale: boolean;
  change: QuantityChange;
  index: number;
  total: number;
  onQty: (variantId: string, q: number) => void;
  onRemove: (line: CartLine) => void;
  disabled?: boolean;
}) {
  const t = useTheme();
  const preparation =
    !stale &&
    g.ready_max_days > 1 &&
    g.lines.every((l) => !l.issue && (l.availability === 'available' || l.availability === 'on_order'))
      ? describeDispatchStage(g.lines[0]?.availability ?? 'available', g.ready_min_days, g.ready_max_days)
      : null;
  return (
    <View testID={`cart-group-${g.key}`} style={{ borderTopWidth: index > 0 ? 1 : 0, borderColor: t.colors.border }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderColor: t.colors.border,
        }}
      >
        <Icon
          name={g.flow === 'import_order' ? 'plane' : g.flow === 'seller_shipping' ? 'store' : 'package'}
          size={18}
          color={t.colors.textSecondary}
        />
        <View style={{ flex: 1 }}>
          <Text variant="label">{g.store.name}</Text>
          <Text variant="caption" color="textSecondary">
            {total > 1 ? `Entrega ${index + 1} · ` : ''}
            {g.label}
            {preparation ? ` · ${preparation}` : ''}
          </Text>
        </View>
      </View>
      {g.lines.map((l, i) => (
        <View key={l.variant_id}>
          {i > 0 ? <Divider inset={14} /> : null}
          <LineRow
            line={l}
            priceKnown={!stale}
            change={change}
            onQty={onQty}
            onRemove={() => onRemove(l)}
            disabled={disabled}
          />
        </View>
      ))}
    </View>
  );
}

function LineRow({
  line: l,
  onQty,
  onRemove,
  disabled,
  priceKnown = true,
  dispatchStage,
  change,
}: {
  line: CartLine;
  change: QuantityChange;
  onQty: (variantId: string, q: number) => void;
  onRemove: () => void;
  disabled?: boolean;
  priceKnown?: boolean;
  dispatchStage?: string | null;
}) {
  const { width } = useWindowDimensions();
  const a = presentOfferAvailability(l.availability, undefined, l.issue);
  const changing = change.variables?.variantId === l.variant_id && change.variables.quantity !== 0;
  const notice =
    change.data?.variantId === l.variant_id && l.quantity === change.data.quantity && priceKnown
      ? change.data.notice
      : null;
  const detail = [variantDisplayTitle(l.variant_title), productConditionLabel(l.product_condition)]
    .filter(Boolean)
    .join(' · ');
  const canEdit = priceKnown && l.issue !== 'unavailable' && l.issue !== 'sold_out';
  return (
    <View style={{ gap: 8, padding: 12 }} testID={`cart-line-${l.variant_id}`}>
      <ScalePressable
        style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}
        accessibilityRole="link"
        accessibilityLabel={[l.title, detail].filter(Boolean).join(' ')}
        onPress={() => router.push({ pathname: '/product/[id]', params: { id: l.product_id, variant: l.variant_id } })}
      >
        <ProductImage
          productId={l.product_id}
          variantId={l.variant_id}
          productIsDemo={false}
          path={l.image_path}
          aspect={1}
          fit="contain"
          style={{ width: width < 360 ? 70 : 86 }}
          radius={10}
        />
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text variant="bodySmall" style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}>
            {l.title}
          </Text>
          {detail ? (
            <Text variant="caption" color="textSecondary">
              {detail}
            </Text>
          ) : null}
          {l.quantity > 1 && priceKnown ? (
            <Text variant="caption" color="textSecondary" tabular testID={`cart-unit-${l.variant_id}`}>
              {formatOfferPrice(l.unit_price_usd)} por unidad
            </Text>
          ) : null}
          {!priceKnown ? (
            <Text variant="caption" color="textSecondary">
              Disponibilidad pendiente de comprobar
            </Text>
          ) : l.availability !== 'available' || l.issue ? (
            <Badge label={a.label} tone={a.tone} />
          ) : null}
          {dispatchStage ? (
            <Text variant="caption" color="textSecondary">
              {dispatchStage}
            </Text>
          ) : null}
        </View>
      </ScalePressable>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ gap: 2 }}>
          {l.quantity > 1 && priceKnown ? (
            <Text variant="caption" color="textSecondary">
              Subtotal
            </Text>
          ) : null}
          <ChangingText value={priceKnown ? formatOfferPrice(l.line_total_usd) : 'pending'}>
            <Text variant="price" tabular testID={`cart-item-total-${l.variant_id}`}>
              {priceKnown ? formatOfferPrice(l.line_total_usd) : 'Precio pendiente'}
            </Text>
          </ChangingText>
        </View>
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          <Stepper
            value={l.quantity}
            min={0}
            max={l.max_quantity}
            disabled={disabled || !canEdit}
            onChange={(q) => (q === 0 ? onRemove() : onQty(l.variant_id, q))}
          />
          <IconButton
            testID={`cart-remove-${l.variant_id}`}
            icon="trash"
            label={`Quitar ${l.title}`}
            disabled={disabled}
            onPress={onRemove}
          />
        </View>
      </View>
      {changing && change.isPending ? (
        <Text variant="caption" color="textSecondary" testID="cart-change-pending" accessibilityLiveRegion="polite">
          Actualizando la cantidad…
        </Text>
      ) : changing && change.isError && priceKnown ? (
        <Text variant="caption" color="danger" accessibilityRole="alert" testID="cart-change-error">
          No pudimos actualizar la cantidad. Intenta de nuevo.
        </Text>
      ) : notice ? (
        <Text variant="caption" color="textSecondary" testID="cart-change-limit" accessibilityLiveRegion="polite">
          {notice}
        </Text>
      ) : canEdit && !l.issue && l.quantity === l.max_quantity ? (
        <Text variant="caption" color="textSecondary">
          Ya tienes el máximo disponible.
        </Text>
      ) : null}
      {l.issue ? (
        <Text variant="caption" color="danger">
          {ISSUE_TEXT[l.issue] ?? 'Revisa este producto.'}
        </Text>
      ) : null}
    </View>
  );
}

/** An empty cart still offers a way forward: a short shelf of picks, measured like any other recommendation. */
function EmptyCart({ header, body, requestedPlan }: { header: React.ReactNode; body: string; requestedPlan?: string }) {
  const t = useTheme();
  const { user } = useAuth();
  const home = useHome();
  const tracking = useViewportTracking();
  const picks = (home.data?.recommended ?? []).filter(canFeature).slice(0, 10);
  return (
    <ImpressionScope tracking={tracking} enabled={!!user}>
      <ScrollView
        testID="cart-empty"
        onScroll={tracking.onScroll}
        onLayout={tracking.onLayout}
        scrollEventThrottle={100}
        contentContainerStyle={{ paddingBottom: 32, width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center' }}
      >
        {header}
        <View
          style={{
            marginHorizontal: 16,
            marginTop: 6,
            marginBottom: 18,
            borderWidth: 1,
            borderColor: t.colors.border,
            backgroundColor: t.colors.surface,
            borderRadius: 18,
            gap: 10,
            alignItems: 'center',
            paddingVertical: 20,
            paddingHorizontal: 14,
          }}
        >
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: t.colors.brandSoft,
            }}
          >
            <Icon name="shopping-bag" size={26} color={t.colors.brand} />
          </View>
          <Text variant="displayM" align="center" accessibilityRole="header">
            Tu carrito está vacío
          </Text>
          <Text variant="bodySmall" align="center" color="textSecondary">
            {body}
          </Text>
          <View
            style={{
              width: '100%',
              maxWidth: 360,
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 10,
              justifyContent: 'center',
              marginTop: 6,
            }}
          >
            <Button
              title="Explorar"
              testID="cart-explore"
              onPress={() => router.navigate('/explore')}
              style={{ flexGrow: 1, paddingHorizontal: 12 }}
            />
            <Button
              title="Favoritos"
              testID="cart-favorites"
              variant="secondary"
              icon="heart"
              onPress={() => router.push('/favorites')}
              style={{ flexGrow: 1, paddingHorizontal: 12 }}
            />
          </View>
          {!user ? (
            <Button
              variant="ghost"
              title="Iniciar sesión"
              testID="cart-empty-login"
              onPress={() => router.push(authTarget('/sign-in', withPlan('/cart', requestedPlan)))}
            />
          ) : null}
        </View>
        {picks.length ? (
          <TrackedSection slot="cart_empty" ids={picks.map((p) => p.id)} visible={2} testID="cart-empty-picks">
            <SectionHeader overline={home.data?.personalized ? 'Para ti' : 'Para empezar'} title="Te puede gustar" />
            <ProductRail products={picks} slot="cart_empty" />
          </TrackedSection>
        ) : null}
      </ScrollView>
    </ImpressionScope>
  );
}

function GuestCartView({ header, requestedPlan }: { header: React.ReactNode; requestedPlan?: string }) {
  const t = useTheme();
  const guest = useGuestCartState();
  const lines = guest.data;
  const current = useGuestCartCatalog(lines.map((line) => line.product_id));
  const online = useOnline();
  const refetchOffers = current.refetch;
  const hasLines = lines.length > 0;
  useFocusEffect(
    useCallback(() => {
      if (hasLines) void refetchOffers();
    }, [hasLines, refetchOffers]),
  );
  const setQty = useSetCartQuantity();
  const [removing, setRemoving] = useState<GuestLine | null>(null);
  const [barHeight, setBarHeight] = useState(180);
  if (guest.isPending)
    return (
      <View>
        {header}
        <View style={{ padding: 16, gap: 14 }}>
          {[0, 1].map((i) => (
            <Skeleton key={i} height={110} radius={t.radii.lg} />
          ))}
        </View>
      </View>
    );
  if (guest.error)
    return (
      <View>
        {header}
        <ErrorState error={guest.error} onRetry={() => guest.refresh()} />
      </View>
    );
  if (!lines.length) {
    return (
      <EmptyCart
        header={header}
        requestedPlan={requestedPlan}
        body="Explora el catálogo o inicia sesión para recuperar el carrito de tu cuenta."
      />
    );
  }
  const reliable = online && !current.isError && !current.isFetching && !!current.data;
  const view = guestCartOffer(lines, current.data, reliable);
  const checkoutBlocked = !reliable || setQty.isPending || view.issues > 0;
  return (
    <>
      <ScrollView
        testID="cart-scroll"
        contentContainerStyle={{
          paddingBottom: barHeight + 24,
          width: '100%',
          maxWidth: MAX_CONTENT,
          alignSelf: 'center',
        }}
      >
        {header}
        <View style={{ paddingHorizontal: 16, gap: 16 }}>
          <Text variant="bodySmall" color="textSecondary" testID="cart-deliveries">
            {view.lines.length} {view.lines.length === 1 ? 'producto' : 'productos'} · {view.units}{' '}
            {view.units === 1 ? 'unidad' : 'unidades'}
          </Text>
          {!online || current.isError ? (
            <View style={{ gap: 8 }}>
              <Banner
                tone="warning"
                icon="circle-alert"
                body={
                  !online
                    ? 'Sin conexión. Tus productos siguen guardados. Actualizaremos precios y disponibilidad cuando vuelva la conexión.'
                    : 'No pudimos actualizar precios y disponibilidad. Tus productos siguen guardados.'
                }
              />
              <Button title="Actualizar productos" variant="secondary" onPress={() => void current.refetch()} />
            </View>
          ) : current.isFetching ? (
            <Text variant="bodySmall" color="textSecondary" accessibilityLiveRegion="polite">
              Actualizando precios y disponibilidad…
            </Text>
          ) : null}
          {view.issues > 0 ? (
            <Banner
              tone="warning"
              icon="circle-alert"
              title="Revisa tu carrito"
              body="Ajusta los productos marcados antes de continuar."
            />
          ) : null}
          {view.groups.map((group) => (
            <Card key={group.key} padded={false}>
              <View style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
                <Text variant="label">{group.storeName}</Text>
              </View>
              {group.lines.map((line, index) => (
                <View key={line.variant_id}>
                  {index > 0 ? <Divider inset={14} /> : null}
                  <LineRow
                    line={line}
                    change={setQty}
                    priceKnown={line.priceKnown}
                    dispatchStage={line.dispatchStage}
                    onQty={(variantId, quantity) => setQty.mutate({ variantId, quantity })}
                    onRemove={() => setRemoving(lines.find((saved) => saved.variant_id === line.variant_id) ?? null)}
                    disabled={setQty.isPending}
                  />
                </View>
              ))}
            </Card>
          ))}
        </View>
      </ScrollView>
      <CartFooter
        items={view.itemsUsd}
        showReference={!checkoutBlocked}
        note="Verás el envío y el total al elegir tu dirección."
        cta="Iniciar sesión para continuar"
        disabled={checkoutBlocked}
        onPress={() => {
          if (!checkoutBlocked && !setQty.busy()) router.push(authTarget('/sign-in', withPlan('/cart', requestedPlan)));
        }}
        onHeightChange={setBarHeight}
        compact={false}
      />
      <ConfirmSheet
        visible={!!removing}
        testID="cart-remove-sheet"
        title="¿Quitar este producto?"
        body={removing?.title}
        confirm="Quitar producto"
        cancel="Conservar producto"
        loading={setQty.isPending}
        error={
          setQty.error && setQty.variables?.quantity === 0 && setQty.variables?.variantId === removing?.variant_id
            ? 'No pudimos quitarlo. Intenta de nuevo.'
            : null
        }
        onClose={() => {
          setRemoving(null);
          setQty.reset();
        }}
        onConfirm={() =>
          removing &&
          setQty.mutate({ variantId: removing.variant_id, quantity: 0 }, { onSuccess: () => setRemoving(null) })
        }
      />
    </>
  );
}

function CartFooter({
  items,
  note,
  cta,
  onPress,
  disabled,
  onHeightChange,
  compact = true,
  showReference = false,
}: {
  items: number | null;
  showReference?: boolean;
  note: string;
  cta: string;
  onPress: () => void;
  disabled?: boolean;
  onHeightChange?: (height: number) => void;
  compact?: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const stacked = !compact || fontScale > 1;
  const status = useRateStatus();
  const rate =
    status.isSuccess &&
    !status.isStale &&
    status.fetchStatus !== 'paused' &&
    status.data?.available &&
    status.data.source !== 'demo'
      ? Number(status.data.rate)
      : null;
  const refLabel =
    showReference &&
    items != null &&
    Number.isFinite(items) &&
    items > 0 &&
    rate != null &&
    Number.isFinite(rate) &&
    rate > 0
      ? formatVES(convertFromUSD(items, rate, 'VES'))
      : null;
  const subtotal = (
    <View
      style={{
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: stacked ? undefined : 132,
        minWidth: 120,
        maxWidth: '100%',
        gap: 1,
      }}
    >
      <View
        style={{
          flexDirection: stacked ? 'row' : 'column',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: stacked ? 'baseline' : 'flex-start',
          columnGap: 8,
        }}
      >
        <Text variant={stacked ? 'subtitle' : 'caption'} color="textSecondary">
          Subtotal
        </Text>
        <ChangingText value={formatOfferPrice(items)}>
          <Text variant="priceLarge" style={{ fontSize: stacked ? 22 : 19 }} tabular testID="cart-subtotal">
            {items == null ? 'Precio pendiente' : formatOfferPrice(items)}
          </Text>
        </ChangingText>
      </View>
      {refLabel ? (
        <Text
          testID="cart-bs"
          variant="caption"
          color="textSecondary"
          tabular
          accessibilityLabel={'Referencia en bolívares, ' + refLabel}
        >
          Ref. {refLabel}
        </Text>
      ) : null}
    </View>
  );
  const action = (
    <Button
      testID="cart-continue"
      title={cta}
      size="lg"
      full={stacked}
      disabled={disabled}
      onPress={onPress}
      accessibilityHint={stacked ? undefined : note}
      style={{ flexGrow: stacked ? 1 : 0, flexShrink: 0, minWidth: 128, maxWidth: '100%' }}
    />
  );
  return (
    <BottomBar testID="cart-footer" maxWidth={MAX_CONTENT} safeArea={false} onHeightChange={onHeightChange}>
      {stacked ? (
        subtotal
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          {subtotal}
          {action}
        </View>
      )}
      <Text variant="caption" color="textMuted">
        {note}
      </Text>
      {stacked ? action : null}
    </BottomBar>
  );
}
