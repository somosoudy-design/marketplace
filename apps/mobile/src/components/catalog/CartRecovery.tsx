import { router } from 'expo-router';
import { useProduct } from '@/lib/hooks';
import { View } from 'react-native';
import { readPendingAdditions, resolveAddition } from '@/lib/operation-intents';
import { assertCurrentActor } from '@/lib/actor-api';
import { useOnline } from '@/lib/query';
import { useTheme } from '@/theme';
import { Banner } from '../ui/States';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Text } from '../ui/Text';
import {
  type PendingAddition,
  type CheckoutSummary,
  additionProductId,
  matchingAdditionProduct,
  pendingAdditionDescription,
} from '@kora/api';
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export function useAdditionCheck(buyerId: string) {
  const qc = useQueryClient();
  const mutationKey = ['cart-write', buyerId];
  const writing = useIsMutating({ mutationKey }) > 0;
  const queryKey = ['pending-cart-additions', buyerId];
  const pending = useQuery({
    queryKey,
    queryFn: () => readPendingAdditions(buyerId),
    enabled: !writing,
    staleTime: 0,
    retry: false,
    networkMode: 'always',
  });
  const online = useOnline();
  const verify = useMutation({
    mutationKey,
    retry: false,
    networkMode: 'always',
    mutationFn: async (row: PendingAddition) => {
      if (qc.isMutating({ mutationKey }) > 1 || !online) throw Error('Espera un momento.');
      const { summary, notice, cancelled, currentUnits } = await resolveAddition(buyerId, row);
      await qc.cancelQueries({ queryKey: ['cart', buyerId] });
      await assertCurrentActor(buyerId);
      qc.setQueryData(['cart', buyerId, null], summary);
      return { notice, cancelled, currentUnits, row };
    },
    onSettled: async (_data, err) => {
      await qc.invalidateQueries({ queryKey, refetchType: 'none' });
      await qc.invalidateQueries({ queryKey: ['checkout', buyerId] });
      // Keep the last usable summary on screen if its replacement was inconclusive.
      if (err) await qc.invalidateQueries({ queryKey: ['cart', buyerId], refetchType: 'none' });
    },
  });
  const next = pending.data?.[0];
  const checking = verify.isPending;
  const busy = writing || pending.isFetching;
  const unreadable = pending.isError;
  return {
    busy,
    checking,
    unreadable,
    next,
    count: pending.data?.length ?? 0,
    blocked: busy || !pending.isSuccess || !!next,
    notice: verify.data?.notice,
    resolved: verify.data,
    failed: verify.isError && verify.variables.intent.key === next?.intent.key,
    check: () => {
      if (busy || qc.isMutating({ mutationKey })) return;
      if (unreadable) void pending.refetch();
      else if (next) verify.mutate(next);
    },
  };
}

type Props = { state: ReturnType<typeof useAdditionCheck>; cart?: CheckoutSummary };

export function AdditionCheck({ state, cart }: Props) {
  const { colors } = useTheme();
  const online = useOnline();
  const { next, resolved, busy, unreadable, failed, count, checking, check } = state;
  const current =
    resolved &&
    cart?.groups.flatMap((group) => group.lines).find((line) => line.variant_id === resolved.row.intent.slot);
  const notice = resolved && current?.quantity === resolved.currentUnits ? resolved.notice : undefined;
  const row = next ?? (notice && resolved?.cancelled ? resolved.row : undefined);
  const productId = additionProductId(row);
  const product = useProduct(productId);
  const match = matchingAdditionProduct(row, product.data);
  const info = next ? pendingAdditionDescription(next, cart, match) : null;
  const heading = unreadable
    ? 'Revisa el carrito'
    : count > 1
      ? count + ' cambios por comprobar'
      : '¿Se agregó el producto?';
  const description = unreadable
    ? 'No pudimos leer los cambios guardados en este dispositivo. Inténtalo de nuevo.'
    : 'Si el cambio sigue pendiente, se cancelará sin agregar más unidades.';
  const action = unreadable ? 'Reintentar' : count > 1 ? 'Comprobar primer cambio' : 'Comprobar cambio';
  const failure = 'No pudimos confirmar el cambio. Revisa tu conexión y vuelve a intentarlo.';

  if (!unreadable && !next && !notice) return null;
  return (
    <View style={{ gap: 10, marginTop: 12 }} testID="cart-add-recovery">
      {notice ? <Banner tone={resolved?.cancelled ? 'info' : 'success'} body={notice} /> : null}
      {!next && row && match ? (
        <Button
          title="Volver al producto"
          testID="cart-revisit-product"
          onPress={() => router.push({ pathname: '/product/[id]', params: { id: match.id, variant: row.intent.slot } })}
        />
      ) : null}
      {next || unreadable ? (
        <View
          style={{
            padding: 14,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.borderStrong,
            backgroundColor: colors.surface,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Icon name="circle-alert" size={19} color={colors.warning} />
            <Text variant="title" style={{ fontSize: 16, flex: 1 }}>
              {heading}
            </Text>
          </View>
          {!unreadable && info ? (
            <View style={{ gap: 3 }}>
              {info.title ? <Text variant="label">{info.title}</Text> : null}
              <Text variant="bodySmall" color="textSecondary">
                {info.detail}
              </Text>
            </View>
          ) : null}
          <Text variant="bodySmall" color="textSecondary">
            {!online && !unreadable ? 'Conéctate para comprobar el cambio.' : description}
          </Text>
          {failed && !unreadable ? (
            <Text variant="bodySmall" color="danger" accessibilityRole="alert">
              {failure}
            </Text>
          ) : null}
          <Button
            full
            testID="cart-check-add"
            title={action}
            icon="refresh-cw"
            disabled={busy || (!online && !unreadable)}
            loading={checking}
            onPress={check}
          />
        </View>
      ) : null}
    </View>
  );
}
