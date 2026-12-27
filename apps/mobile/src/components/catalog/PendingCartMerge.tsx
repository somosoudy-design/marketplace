import { checkedCartSummary } from '@kora/api';
import { variantDisplayTitle } from '@kora/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/lib/auth';
import { captureActorApi } from '@/lib/actor-api';
import { guestCart, type GuestLine } from '@/lib/guest-cart';
import { intentKey } from '@/lib/ids';
import { useTheme } from '@/theme';
import { Banner } from '../ui/States';
import { Button } from '../ui/Button';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { Icon } from '../ui/Icon';
import { ScalePressable } from '../ui/Pressable';
import { Text } from '../ui/Text';

export function PendingCartMerge() {
  const { user, cartSyncing, cartSyncError, retryCartSync } = useAuth();
  const { colors } = useTheme();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selection, setRemove] = useState<{ key: string; line: GuestLine } | null>(null);
  const pending = useQuery({
    queryKey: ['pending-guest-merge', user?.id, cartSyncError],
    queryFn: () => guestCart.pendingMerge(user!.id),
    enabled: !!user && !!cartSyncError,
    networkMode: 'always',
    retry: false,
  });
  if (!user) return null;
  if (!cartSyncError) return notice && !cartSyncing ? <Banner tone="success" body={notice} /> : null;
  const lines = pending.data?.lines ?? [];
  const remove =
    selection &&
    pending.data?.key === selection.key &&
    lines.some((line) => line.variant_id === selection.line.variant_id)
      ? selection.line
      : null;
  const reconcilePending = async () => {
    if (!pending.data || !remove || running.current || cartSyncing) return;
    const reserved = pending.data;
    running.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const bound = await captureActorApi(user.id);
      const current = await guestCart.pendingMerge(user.id);
      if (
        !current ||
        current.key !== reserved.key ||
        current.payloadJson !== reserved.payloadJson ||
        !current.lines.some((line) => line.variant_id === remove.variant_id)
      )
        throw new Error('Tus productos cambiaron. Vuelve a revisar la lista.');
      await bound.assertCurrent();
      const result = await bound.api.cart.cancelIntent(
        {
          operation: 'merge',
          payload: reserved.lines.map((line) => ({ variant_id: line.variant_id, quantity: line.quantity })),
        },
        reserved.key,
      );
      await bound.assertCurrent();
      if (result.state === 'completed') {
        const summary = checkedCartSummary(await bound.api.cart.summaryReviewed());
        await bound.assertCurrent();
        qc.setQueryData(['cart', user.id, null], summary);
        await guestCart.completeMerge(reserved);
        setNotice('Los productos ya se habían agregado. Revisa las cantidades en el carrito.');
      } else {
        await guestCart.replaceCancelledMerge(
          reserved,
          reserved.lines.filter((line) => line.variant_id !== remove.variant_id).map((line) => line.variant_id),
          () => intentKey('merge'),
          result,
        );
        setNotice('Quitaste el producto de la lista pendiente.');
      }
      await bound.assertCurrent();
      await qc.invalidateQueries({ queryKey: ['cart', user.id] });
      await pending.refetch();
      setRemove(null);
      retryCartSync();
    } catch (e) {
      setError((e as Error).message || 'No pudimos comprobar el cambio. Tus productos siguen guardados.');
      await pending.refetch();
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  const disabled = busy || cartSyncing;
  return (
    <View
      testID="cart-sync-pending"
      style={{
        gap: 10,
        marginTop: 12,
        padding: 14,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.borderStrong,
        borderRadius: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="circle-alert" color={colors.warning} size={19} />
        <Text variant="title" style={{ fontSize: 16, flex: 1 }}>
          {lines.length === 1
            ? '1 producto pendiente'
            : lines.length
              ? lines.length + ' productos pendientes'
              : 'Carrito pendiente'}
        </Text>
      </View>
      <Text variant="bodySmall" color="textSecondary" accessibilityRole="alert">
        {pending.isError ? pending.error.message : cartSyncError}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <Button
          testID="cart-sync-retry"
          title="Reintentar"
          icon="refresh-cw"
          size="sm"
          style={{ flexGrow: 1, paddingHorizontal: 8, minHeight: 44 }}
          disabled={disabled || !!remove}
          onPress={retryCartSync}
        />
        {lines.length ? (
          <ScalePressable
            testID="cart-sync-show"
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            disabled={disabled}
            onPress={() => setExpanded(!expanded)}
            style={{
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              flexGrow: 1,
              gap: 3,
            }}
          >
            <Text variant="label" color="brand">
              {expanded ? 'Ocultar' : 'Ver productos'}
            </Text>
            <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.brand} />
          </ScalePressable>
        ) : null}
      </View>
      {expanded
        ? lines.map((line) => {
            const variant = variantDisplayTitle(line.variant_title);
            return (
              <View
                key={line.variant_id}
                style={{
                  borderTopWidth: 1,
                  borderColor: colors.border,
                  paddingTop: 10,
                  flexDirection: 'row',
                  gap: 6,
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="label">{line.title || 'Producto guardado'}</Text>
                  <Text variant="bodySmall" color="textSecondary">
                    {[variant, line.quantity === 1 ? '1 unidad' : line.quantity + ' unidades']
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <ScalePressable
                  testID={'cart-sync-remove-' + line.variant_id}
                  accessibilityRole="button"
                  accessibilityLabel={'Quitar de pendientes ' + line.title + (variant ? ' · ' + variant : '')}
                  style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }}
                  disabled={disabled}
                  onPress={() => {
                    setError(null);
                    if (pending.data) setRemove({ key: pending.data.key, line });
                  }}
                >
                  <Icon name="trash" size={19} color={colors.textSecondary} />
                </ScalePressable>
              </View>
            );
          })
        : null}
      <ConfirmSheet
        testID="cart-sync-decision"
        visible={!!remove}
        title="¿Quitar de pendientes?"
        body={(remove?.title ?? '') + '. Si ya está en el carrito, podrás ajustar la cantidad allí.'}
        confirm="Quitar"
        cancel="Conservar"
        loading={busy}
        error={error}
        onConfirm={() => void reconcilePending()}
        onClose={() => {
          if (!running.current) {
            setRemove(null);
            setError(null);
          }
        }}
      />
    </View>
  );
}
