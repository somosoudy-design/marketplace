import {
  buyerCancellationMessages,
  cancelBuyerOrder,
  canCancelBuyerOrder,
  type CancellationResult,
  type OrderDetail,
  buyerCaseIndex,
  canReportDelivery,
  currentBuyerCase,
  canEditReview,
  ratingPurchases,
  type BuyerCase,
  type Fulfillment,
  type FulfillmentEvent,
  type FulfillmentStep,
  type MyReview,
  type OrderItem,
} from '@kora/api';
import {
  D,
  orderBalanceUsd,
  nextBuyerPayment,
  obligationBalanceUsd,
  paymentRecordAmount,
  OBLIGATION_STATUS_LABEL,
  buyerDeliveryLabel,
  buyerOrderSummary,
  describeEtaDates,
  formatOfferPrice,
  formatRate,
  productConditionLabel,
  OBLIGATION_KIND_LABEL,
  ORDER_STATUS_LABEL,
  PAYMENT_RECORD_LABEL,
  type Currency,
  variantDisplayTitle,
} from '@kora/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useRef } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SummaryRow } from '@/components/checkout/Rows';
import { ProductImage } from '@/components/catalog/ProductImage';
import { ReviewSheet } from '@/components/reviews/ReviewSheet';
import { Stars } from '@/components/reviews/Reviews';
import { Badge } from '@/components/ui/Badge';
import { ScalePressable } from '@/components/ui/Pressable';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Icon } from '@/components/ui/Icon';
import { Card, Divider, ListRow } from '@/components/ui/Layout';
import { Skeleton } from '@/components/ui/Skeleton';
import { Banner, EmptyState, ErrorState, OfflineState, StaleNotice, waitingForNetwork } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { paymentRecordTone, paymentTone, shortDate, shortDateTime } from '@/lib/format';
import { useFulfillmentSteps, useOrder } from '@/lib/hooks';
import { CLAIM_STATUS } from '@/lib/claims';
import { qk } from '@/lib/query';
import { apiForActor } from '@/lib/supabase';
import { captureActorApi } from '@/lib/actor-api';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/theme';
import { ScreenErrorBoundary } from '@/components/ErrorBoundary';

export const ErrorBoundary = ScreenErrorBoundary;

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, ready } = useAuth();
  if (!ready) return <Skeleton height={96} />;
  if (!user)
    return (
      <EmptyState
        icon="receipt"
        title="Inicia sesión para ver tu pedido"
        action="Iniciar sesión"
        onAction={() => router.push('/sign-in')}
      />
    );
  return <OwnedOrder key={user.id + '/' + id} id={id} buyer={user.id} />;
}
function OwnedOrder({ id, buyer }: { id: string; buyer: string }) {
  const t = useTheme();
  const qc = useQueryClient();
  const order = useOrder(id);
  const steps = useFulfillmentSteps();
  const itemIds = order.data?.order_items.map((i) => i.id) ?? [];
  const delivered = order.data?.fulfillments.some((f) => f.status === 'delivered') ?? false;
  const myReviews = useQuery({
    queryKey: [...qk.myReviews(id), buyer],
    queryFn: async () => ratingPurchases(await apiForActor(buyer), buyer, { orderId: id }),
    enabled: delivered && itemIds.length > 0 && order.data?.buyer_id === buyer,
    staleTime: 0,
    retry: false,
    gcTime: 0,
  });
  const [reviewNote, setReviewNote] = useState('');
  const ownedRatings = myReviews.data?.reviews ?? [];
  const ratedIds =
    myReviews.isSuccess && myReviews.fetchStatus !== 'paused' && !myReviews.isFetching
      ? myReviews.data.items.map((i) => i.id)
      : [];
  const [reviewing, setReviewing] = useState<OrderItem | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<OrderDetail | null>(null);
  const [cancelStatus, setCancelStatus] = useState<CancellationResult['status'] | null>(null);
  const [hold, setHold] = useState<'unknown' | 'cancelled' | null>(null);
  const gate = useRef(false);
  const claims = useQuery({
    queryKey: ['delivery-cases', buyer, id],
    queryFn: async () => buyerCaseIndex(await apiForActor(buyer), buyer, id),
    enabled: order.data?.buyer_id === buyer,
    retry: false,
    staleTime: 15_000,
    gcTime: 0,
  });
  const cancel = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async (snapshot: OrderDetail) => cancelBuyerOrder(await captureActorApi(buyer), buyer, snapshot, 'app'),
    onSuccess: async (result) => {
      const key = [...qk.order(id), buyer];
      if (result.status === 'cancelled' || result.status === 'unknown') setHold(result.status);
      await qc.cancelQueries({ queryKey: key, exact: true });
      if (result.latest) qc.setQueryData(key, result.latest);
      setCancelStatus(result.status);
      if (!result.latest) void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: [...qk.orders, buyer] });
    },
    onError: () => setCancelStatus('failed'),
  });
  const refreshOrder = async () => {
    const next = await order.refetch();
    if (next.isSuccess && next.data?.id === id && next.data.buyer_id === buyer && hold === 'unknown') setHold(null);
  };
  const closeCancel = () => {
    if (cancel.isPending) return;
    setConfirmCancel(null);
    setCancelStatus(null);
    gate.current = false;
  };

  if (order.isError && !order.data) return <ErrorState error={order.error} onRetry={() => order.refetch()} />;
  if (waitingForNetwork(order)) return <OfflineState />;
  const o = order.data;
  if (order.isLoading)
    return (
      <View style={{ padding: 16, gap: 12, flex: 1, backgroundColor: t.colors.background }}>
        {[100, 180, 240].map((h, i) => (
          <Skeleton key={i} height={h} radius={t.radii.lg} />
        ))}
      </View>
    );
  if (!o || o.id !== id || o.buyer_id !== buyer)
    return <EmptyState icon="receipt" title="No encontramos este pedido" />;

  const outstanding = orderBalanceUsd(o);
  const { review: pendingPayment, payment: paymentLabel } = buyerOrderSummary(o);
  const outdated = order.fetchStatus === 'paused' || order.isError;
  const locked = !!hold && o.status !== 'cancelled';
  const canPay = !outdated && !hold && !!nextBuyerPayment(o);
  const canCancel = !outdated && !hold && canCancelBuyerOrder(o, buyer);
  // cancelling closes the lines as "refunded" so nothing stays owed; with nothing paid, no money went back
  const voided = o.status === 'cancelled' && D(o.paid_usd).isZero();
  const ship = o.ship_to as Record<string, string> | null;
  // delivered items still without the buyer's opinion: one tap from the top of the order to rate the first
  const unrated =
    myReviews.isSuccess && o.status !== 'cancelled'
      ? o.order_items.filter(
          (it) =>
            o.fulfillments.some((f) => f.id === it.fulfillment_id && f.status === 'delivered') &&
            ratedIds.includes(it.id) &&
            !ownedRatings.some((r) => r.order_item_id === it.id),
        )
      : [];

  return (
    <ScrollView
      testID="order-scroll"
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={{
        padding: 16,
        gap: 16,
        paddingBottom: 48,
        width: '100%',
        maxWidth: 720,
        alignSelf: 'center',
      }}
      refreshControl={
        <RefreshControl
          refreshing={order.isRefetching}
          onRefresh={() => {
            void refreshOrder();
            void steps.refetch();
          }}
          tintColor={t.colors.brand}
        />
      }
    >
      <Stack.Screen options={{ title: o.number }} />
      <StaleNotice q={order} />
      <View style={{ gap: 8 }}>
        <Text variant="displayM" testID="order-number">
          Pedido {o.number}
        </Text>
        <Text variant="bodySmall" color="textMuted">
          Realizado el {shortDateTime(o.placed_at)}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Badge
            label={hold === 'cancelled' ? 'Cancelado' : (ORDER_STATUS_LABEL[o.status] ?? o.status)}
            tone={o.status === 'cancelled' ? 'muted' : o.status === 'completed' ? 'success' : 'brand'}
          />
          {paymentLabel && !locked && (
            <Badge label={paymentLabel} tone={pendingPayment ? 'info' : paymentTone(o.payment_status)} />
          )}
        </View>
      </View>

      {locked && hold ? (
        <Banner tone={hold === 'cancelled' ? 'success' : 'warning'} body={buyerCancellationMessages[hold]}>
          <Button
            title="Actualizar pedido"
            disabled={order.isFetching}
            variant="ghost"
            onPress={() => void refreshOrder()}
          />
        </Banner>
      ) : null}
      {o.status === 'cancelled' ? (
        <Banner tone="info" icon="x" title="Pedido cancelado" body={o.cancel_reason ?? undefined} />
      ) : null}
      {o.payment_status === 'refund_due' ? (
        <Banner
          tone="info"
          icon="wallet"
          title="Reembolso en proceso"
          body="Te contactaremos para enviarte el reembolso por el método acordado."
        />
      ) : null}
      {reviewNote ? <Banner tone="success" body={reviewNote} /> : null}
      {myReviews.isError ? (
        <Banner tone="warning" body="No pudimos comprobar tus opiniones.">
          <Button title="Actualizar" onPress={() => myReviews.refetch()} variant="ghost" />
        </Banner>
      ) : null}
      {unrated.length ? (
        <Banner
          tone="brand"
          icon="star"
          title="¿Qué tal te llegó?"
          body={
            unrated.length === 1
              ? 'Tu opinión ayuda a otros compradores y a la tienda.'
              : `Tienes ${unrated.length} productos por calificar. Tu opinión ayuda a otros compradores.`
          }
        >
          <Button
            testID="order-rate"
            title={unrated.length === 1 ? 'Calificar' : 'Calificar el primero'}
            icon="star"
            size="sm"
            variant="secondary"
            onPress={() => setReviewing(unrated[0]!)}
            style={{ alignSelf: 'flex-start', marginTop: 8 }}
          />
        </Banner>
      ) : null}

      {/* payments */}
      <Card style={{ gap: 10 }}>
        <Text variant="title">Pagos</Text>
        {Number(o.refunded_usd) > 0 ? (
          <Text variant="caption" color="textSecondary">
            {voided ? 'Anulado al cancelar' : 'Ya descontado del total'} · {formatOfferPrice(o.refunded_usd)}
          </Text>
        ) : null}
        <SummaryRow
          label={Number(o.refunded_usd) > 0 ? 'Total actualizado' : 'Total'}
          value={formatOfferPrice(o.total_usd)}
        />
        <SummaryRow label="Pagado y confirmado" value={formatOfferPrice(o.paid_usd)} />
        <Divider />
        {!locked && o.status !== 'cancelled' ? (
          <SummaryRow label="Saldo pendiente" value={formatOfferPrice(outstanding)} strong testID="order-outstanding" />
        ) : null}
        {!locked && o.payment_obligations.length > 1 ? (
          <View style={{ gap: 8, marginTop: 4 }}>
            {o.payment_obligations.map((x) => {
              const remaining = obligationBalanceUsd(x);
              return (
                <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon
                    name={x.status === 'paid' ? 'circle-check' : 'clock'}
                    size={16}
                    color={x.status === 'paid' ? t.colors.success : t.colors.textMuted}
                  />
                  <Text variant="bodySmall" style={{ flex: 1 }}>
                    {OBLIGATION_KIND_LABEL[x.kind]}
                    {x.kind === 'installment' ? ` ${x.seq}` : ''}
                    {x.due_date && remaining > 0 ? ` · ${shortDate(x.due_date)}` : ''}
                    {'\n'}
                    <Text variant="caption" color="textMuted">
                      {OBLIGATION_STATUS_LABEL[x.status]}
                      {remaining > 0 ? ' · por pagar' : ''}
                    </Text>
                  </Text>
                  <Text variant="label" tabular>
                    {remaining > 0
                      ? formatOfferPrice(remaining)
                      : x.status === 'paid'
                        ? formatOfferPrice(x.paid_usd)
                        : '—'}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}
        {o.payments.length ? <Divider /> : null}
        {o.payments.map((p) => {
          const record = paymentRecordAmount(p);
          return (
            <View key={p.id} style={{ gap: 2 }} testID={`payment-${p.number}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <Text variant="bodySmall" style={{ fontFamily: 'PlusJakartaSans_600SemiBold', flexShrink: 1 }}>
                  {p.number} · {record.adjusted ? 'Recibido ' : ''}
                  {formatOfferPrice(record.amount, p.currency as Currency)}
                </Text>
                <Badge label={PAYMENT_RECORD_LABEL[p.status] ?? p.status} tone={paymentRecordTone(p.status)} />
              </View>
              <Text variant="caption" color="textMuted">
                {record.adjusted ? 'Reportaste ' + formatOfferPrice(p.amount, p.currency as Currency) + ' · ' : ''}
                {shortDateTime(p.created_at)}
                {p.currency === 'VES' && p.rate_applied ? ` · ${formatRate(p.rate_applied)}` : ''}
                {p.usd_recognized ? ` · acreditado ${formatOfferPrice(p.usd_recognized)}` : ''}
              </Text>
              {p.rejection_reason ? (
                <Text variant="caption" color="danger">
                  {p.rejection_reason}
                </Text>
              ) : null}
            </View>
          );
        })}
        {canPay ? (
          <Button
            testID="order-pay"
            title={pendingPayment ? 'Pago en verificación' : 'Pagar ahora'}
            disabled={pendingPayment}
            onPress={() => router.push({ pathname: '/pay/[orderId]', params: { orderId: o.id } })}
            style={{ marginTop: 6 }}
          />
        ) : null}
      </Card>

      {/* deliveries */}
      {o.fulfillments.map((f, i) => (
        <FulfillmentCard
          voided={voided}
          loadingSteps={steps.isLoading}
          key={f.id}
          f={f}
          index={i}
          total={o.fulfillments.length}
          items={o.order_items.filter((it) => it.fulfillment_id === f.id)}
          steps={(steps.data ?? []).filter((s) => s.flow === f.flow)}
          reviews={ownedRatings}
          ratedIds={o.status === 'cancelled' ? [] : ratedIds}
          onReview={setReviewing}
          claim={currentBuyerCase(claims.data ?? [], f.id) ?? undefined}
          canClaim={canReportDelivery(f.status, o.status)}
          claimError={claims.isError}
        />
      ))}

      {ship ? (
        <Card style={{ gap: 4 }}>
          <Text variant="label">Entrega a</Text>
          <Text variant="bodySmall" color="textSecondary">
            {ship.recipient} · {ship.phone}
          </Text>
          <Text variant="bodySmall" color="textSecondary">
            {ship.line1}
          </Text>
          <Text variant="bodySmall" color="textSecondary">
            {[ship.municipality, ship.city, ship.region_name].filter(Boolean).join(', ')}
          </Text>
        </Card>
      ) : null}

      {canCancel ? (
        <Button
          testID="order-cancel"
          title="Cancelar pedido"
          variant="ghost"
          disabled={order.isFetching}
          onPress={() => setConfirmCancel(o)}
        />
      ) : null}
      <ConfirmSheet
        visible={!!confirmCancel}
        testID="order-cancel-sheet"
        title={
          cancelStatus === 'cancelled'
            ? 'Pedido cancelado'
            : cancelStatus
              ? 'Revisa tu pedido'
              : '¿Cancelar este pedido?'
        }
        body={
          cancelStatus === 'cancelled'
            ? 'Ya no tienes que pagar este pedido.'
            : cancelStatus
              ? undefined
              : confirmCancel
                ? 'Pedido ' +
                  confirmCancel.number +
                  '\n' +
                  buyerOrderSummary(confirmCancel).units +
                  ' · ' +
                  formatOfferPrice(confirmCancel.total_usd) +
                  '\n\nSe liberarán los productos reservados. Si cambias de opinión, tendrás que hacer un nuevo pedido.'
                : undefined
        }
        confirm="Cancelar pedido"
        resolved={!!cancelStatus}
        cancel={cancelStatus && cancelStatus !== 'refused' ? 'Ver pedido' : 'Conservar el pedido'}
        loading={cancel.isPending}
        error={cancelStatus && cancelStatus !== 'cancelled' ? buyerCancellationMessages[cancelStatus] : null}
        onConfirm={() => {
          if (!gate.current && confirmCancel && !cancelStatus && !cancel.isPending) {
            gate.current = true;
            cancel.mutate(confirmCancel);
          }
        }}
        onClose={closeCancel}
      />
      <ReviewSheet
        key={reviewing?.id ?? 'none'}
        item={reviewing}
        onSaved={(status) => {
          setReviewNote(
            status === 'hidden' ? 'Tu opinión sigue oculta por moderación.' : 'Gracias por calificar tu compra.',
          );
        }}
        existing={ownedRatings.find((r) => r.order_item_id === reviewing?.id)}
        orderId={id}
        onClose={() => setReviewing(null)}
      />
    </ScrollView>
  );
}

function FulfillmentCard({
  f,
  index,
  total,
  items,
  steps,
  loadingSteps,
  reviews,
  ratedIds,
  onReview,
  claim,
  voided,
  canClaim,
  claimError,
}: {
  loadingSteps: boolean;
  f: Fulfillment & { fulfillment_events: FulfillmentEvent[] };
  index: number;
  total: number;
  items: OrderItem[];
  steps: FulfillmentStep[];
  reviews: MyReview[];
  ratedIds: string[];
  onReview: (item: OrderItem) => void;
  claim?: BuyerCase;
  canClaim: boolean;
  claimError: boolean;
  voided: boolean;
}) {
  const t = useTheme();
  const reached = new Map<string, string>();
  f.fulfillment_events.filter((e) => e.visible_to_buyer).forEach((e) => reached.set(e.step_code, e.created_at));
  const current = steps.find((s) => s.code === f.status);
  const visibleSteps = steps.filter((s) => !s.is_terminal || s.code === f.status || s.code === 'delivered');
  return (
    <Card padded={false} style={{ overflow: 'hidden' }}>
      <View style={{ padding: 16, gap: 6, backgroundColor: t.colors.surfaceSunken }}>
        <Text variant="overline" color="textMuted">
          {total > 1 ? `ENTREGA ${index + 1} DE ${total}` : 'ENTREGA'}
        </Text>
        {loadingSteps && !current ? (
          <Skeleton height={24} width={170} radius={8} />
        ) : (
          <Text variant="title" testID={`fulfillment-status-${index}`}>
            {buyerDeliveryLabel(f.status, current?.buyer_label)}
          </Text>
        )}
        {current?.buyer_description ? (
          <Text variant="bodySmall" color="textSecondary">
            {current.buyer_description}
          </Text>
        ) : null}
        {f.eta_min_date && f.eta_max_date && f.status !== 'delivered' && f.status !== 'cancelled' ? (
          <Text variant="bodySmall" color="brand">
            {describeEtaDates(f.eta_min_date, f.eta_max_date)}
          </Text>
        ) : null}
        {f.tracking_number ? (
          <Text variant="bodySmall" selectable>
            Guía {f.carrier_name ? `${f.carrier_name} ` : ''}
            <Text variant="bodySmall" style={{ fontFamily: 'PlusJakartaSans_700Bold' }}>
              {f.tracking_number}
            </Text>
          </Text>
        ) : null}
        <Text variant="caption" color="textMuted">
          {f.shipping_method_name}
        </Text>
      </View>
      {visibleSteps.length > 0 && (
        <View style={{ padding: 16, gap: 0 }}>
          {visibleSteps.map((s, i) => {
            const at = reached.get(s.code);
            const isCurrent = s.code === f.status;
            const done = !!at;
            return (
              <View
                key={s.code}
                style={{ flexDirection: 'row', gap: 12 }}
                accessibilityLabel={`${s.buyer_label ?? s.label}${done ? ', completado' : ''}`}
              >
                <View style={{ alignItems: 'center', width: 18 }}>
                  <View
                    style={{
                      width: isCurrent ? 16 : 12,
                      height: isCurrent ? 16 : 12,
                      borderRadius: 8,
                      marginTop: 3,
                      backgroundColor: done ? t.colors.brand : t.colors.surface,
                      borderWidth: 2,
                      borderColor: done ? t.colors.brand : t.colors.borderStrong,
                    }}
                  />
                  {i < visibleSteps.length - 1 ? (
                    <View
                      style={{
                        width: 2,
                        flex: 1,
                        minHeight: 18,
                        backgroundColor:
                          done && reached.has(visibleSteps[i + 1]!.code) ? t.colors.brand : t.colors.border,
                      }}
                    />
                  ) : null}
                </View>
                <View style={{ flex: 1, paddingBottom: 14 }}>
                  <Text variant={isCurrent ? 'label' : 'bodySmall'} color={done ? 'text' : 'textMuted'}>
                    {s.buyer_label ?? s.label}
                  </Text>
                  {at ? (
                    <Text variant="caption" color="textMuted">
                      {shortDateTime(at)}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
      <Divider />
      {items.map((it) => {
        const review = reviews.find((r) => r.order_item_id === it.id);
        const variant = variantDisplayTitle(it.variant_title);
        const condition = productConditionLabel(it.product_condition);
        const line = (variant ? variant + ' · ' : '') + it.quantity + ' × ' + formatOfferPrice(it.unit_price_usd);
        const refund =
          it.refunded_qty > 0
            ? voided
              ? 'Cancelado'
              : `Reembolsado: ${it.refunded_qty} (${formatOfferPrice(it.refunded_usd)})`
            : undefined;
        const reviewState = review ? (review.status === 'hidden' ? 'Oculta por moderación' : 'Tu opinión') : undefined;
        return (
          <View key={it.id} style={{ gap: 8, padding: 14 }}>
            <ScalePressable
              accessibilityRole="link"
              accessibilityLabel={[
                'Ver',
                it.title,
                condition,
                line,
                refund,
                reviewState,
                review && review.rating + ' de 5',
              ]
                .filter(Boolean)
                .join(' ')}
              onPress={() =>
                router.push({
                  pathname: '/product/[id]',
                  params: { id: it.product_id, ...(it.variant_id ? { variant: it.variant_id } : {}) },
                })
              }
              style={{ flexDirection: 'row', gap: 12, width: '100%' }}
            >
              <ProductImage
                productId={it.product_id}
                variantId={it.variant_id}
                productIsDemo={false}
                path={it.image_path}
                style={{ width: 48 }}
                radius={t.radii.sm}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodySmall" numberOfLines={2}>
                  {it.title}
                </Text>
                {condition ? <Text variant="caption">{condition}</Text> : null}
                <Text variant="caption" color="textMuted">
                  {line}
                </Text>
                {refund ? (
                  <Text variant="caption" color={voided ? 'textMuted' : 'info'}>
                    {refund}
                  </Text>
                ) : null}
                {review ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Stars value={review.rating} size={12} />
                    <Text variant="caption" color="textMuted">
                      {reviewState}
                    </Text>
                  </View>
                ) : null}
              </View>
            </ScalePressable>
            {review && !canEditReview(review) ? (
              <Text color="textSecondary" variant="caption">
                Terminó el plazo de edición de 60 días.
              </Text>
            ) : null}
            {f.status === 'delivered' && ratedIds.includes(it.id) && (!review || canEditReview(review)) ? (
              <Button
                testID={`review-${it.id}`}
                title={review ? 'Editar' : 'Calificar'}
                size="sm"
                variant={review ? 'ghost' : 'secondary'}
                icon={review ? undefined : 'star'}
                onPress={() => onReview(it)}
              />
            ) : null}
          </View>
        );
      })}
      {claim ? (
        <>
          <Divider />
          <ListRow
            testID={`claim-row-${f.id}`}
            icon="message-circle"
            title={`Reclamo ${claim.number}`}
            subtitle={CLAIM_STATUS[claim.status]?.label ?? claim.status}
            onPress={() => router.push({ pathname: '/claim/[fulfillmentId]', params: { fulfillmentId: f.id } })}
          />
        </>
      ) : canClaim || claimError ? (
        <View style={{ padding: 14, paddingTop: 0 }}>
          <Button
            testID={`claim-open-${f.id}`}
            title={claimError ? 'Consultar reclamos' : 'Reportar un problema'}
            variant="secondary"
            size="sm"
            icon="message-circle"
            onPress={() => router.push({ pathname: '/claim/[fulfillmentId]', params: { fulfillmentId: f.id } })}
          />
        </View>
      ) : null}
    </Card>
  );
}
