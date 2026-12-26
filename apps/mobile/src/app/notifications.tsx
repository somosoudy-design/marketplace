import { isPrivateCatalogPresentation } from '@/lib/catalog-exhibition';
import { caseFromNotification, type Notification } from '@kora/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router/react-navigation';
import { RefreshControl, SectionList, StyleSheet, View, type ViewToken } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/auth';
import { Icon, type IconName } from '@/components/ui/Icon';
import { ScalePressable } from '@/components/ui/Pressable';
import { Skeleton } from '@/components/ui/Skeleton';
import { Banner, EmptyState, ErrorState, OfflineState, waitingForNetwork } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { timeAgo } from '@/lib/format';
import { useNotifications } from '@/lib/hooks';
import { noticeClaim, noticeTarget } from '@/lib/notice-target';
import { qk } from '@/lib/query';
import { apiForActor } from '@/lib/supabase';
import { useTheme, type Theme } from '@/theme';

const NOTICE_VIEWABILITY = { itemVisiblePercentThreshold: 60, minimumViewTime: 1500 };

type Kind = 'good' | 'attention' | 'problem' | 'shipping' | 'neutral';
const KIND: Record<string, { icon: IconName; kind: Kind }> = {
  order_placed: { icon: 'receipt', kind: 'neutral' },
  payment_received: { icon: 'hourglass', kind: 'neutral' },
  payment_confirmed: { icon: 'circle-check', kind: 'good' },
  payment_rejected: { icon: 'circle-alert', kind: 'problem' },
  fulfillment_update: { icon: 'truck', kind: 'shipping' },
  order_dispatched: { icon: 'truck', kind: 'shipping' },
  order_delivered: { icon: 'package', kind: 'good' },
  installment_due: { icon: 'calendar', kind: 'attention' },
  claim_update: { icon: 'message-circle', kind: 'attention' },
  back_in_stock: { icon: 'bell', kind: 'good' },
  seller_new_order: { icon: 'store', kind: 'neutral' },
  product_moderation: { icon: 'shield-check', kind: 'neutral' },
  system: { icon: 'info', kind: 'neutral' },
};

function swatch(t: Theme, k: Kind): [string, string] {
  switch (k) {
    case 'good':
      return [t.colors.successSoft, t.colors.success];
    case 'attention':
      return [t.colors.warningSoft, t.colors.warning];
    case 'problem':
      return [t.colors.dangerSoft, t.colors.danger];
    case 'shipping':
      return [t.colors.infoSoft, t.colors.info];
    default:
      return [t.colors.brandSoft, t.colors.brand];
  }
}

function dayBucket(iso: string): string {
  const d = new Date(iso);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const diff = (start.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400_000;
  if (diff <= 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  if (diff < 7) return 'Esta semana';
  return 'Anteriores';
}

export default function NotificationsScreen() {
  const { ready, user } = useAuth();
  if (!ready) return <Skeleton height={68} />;
  if (!user)
    return (
      <EmptyState
        icon="bell"
        title="Inicia sesión para ver tus avisos"
        action="Iniciar sesión"
        onAction={() => router.push('/sign-in')}
      />
    );
  return <NotificationInbox key={user.id} buyer={user.id} />;
}

function NotificationInbox({ buyer }: { buyer: string }) {
  const t = useTheme();
  const qc = useQueryClient();
  const q = useNotifications();
  const items = useMemo(() => q.data?.filter((n) => n.user_id === buyer), [buyer, q.data]);
  const [unreadOnly, setUnread] = useState(false);
  const [warning, setWarning] = useState('');
  const [opening, setOpening] = useState('');
  const waiting = useRef(false);
  const focused = useIsFocused();
  const visit = useRef(0);
  useEffect(() => {
    const active = visit.current + 1;
    visit.current = active;
    return () => {
      visit.current = active + 1;
    };
  }, [focused]);
  const pending = useRef(new Set<string>());
  const checkClaim = (n: Notification) => noticeClaim(n.kind, n.data as Record<string, unknown> | null);
  const mark = async (ids: string[]) => {
    const chosen = ids.filter((id) => !pending.current.has(id) && items?.some((n) => n.id === id && !n.read_at));
    if (!chosen.length) return [];
    chosen.forEach((id) => pending.current.add(id));
    try {
      const bound = await apiForActor(buyer);
      await bound.api.account.markNotificationsRead(chosen);
      await bound.assertCurrent();
      return chosen;
    } finally {
      chosen.forEach((id) => pending.current.delete(id));
    }
  };

  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const markAll = useMutation({
    mutationFn: mark,
    retry: false,
    networkMode: 'always',
    onSuccess: async (ids) => {
      setFresh((previous) => new Set([...previous, ...ids]));
      if (ids.length) await qc.invalidateQueries({ queryKey: [...qk.notifications, buyer] });
    },
  });
  // SectionList invokes this stable callback only after a row stays at least 60% visible for 1.5 seconds.
  // Loaded pages are NOT assumed read. Off-screen notices remain unread until viewed or explicitly marked.
  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken<Notification>[] }) => {
    setVisibleIds(
      viewableItems.filter((item) => item.isViewable && typeof item.item?.id === 'string').map((item) => item.item.id),
    );
  }, []);
  const visible = new Set(visibleIds);
  const unreadItems = (items ?? []).filter((n) => !n.read_at && !fresh.has(n.id));
  const unreadLoaded = unreadItems.map((n) => n.id);
  const unreadVisible = unreadItems
    .filter((n) => visible.has(n.id) && !checkClaim(n))
    .map((n) => n.id)
    .join(',');
  async function open(n: Notification) {
    if (!focused || waiting.current || n.user_id !== buyer) return;
    const current = visit.current;
    const data = n.data as Record<string, unknown> | null;
    const link = noticeTarget(n.kind, data);
    if (!link) return;
    waiting.current = true;
    setOpening(n.id);
    setWarning('');
    try {
      const bound = await apiForActor(buyer);
      const key = checkClaim(n);
      const claim = key ? await caseFromNotification(bound, buyer, key) : null;
      if (current !== visit.current) return;
      if (!n.read_at && !fresh.has(n.id)) {
        try {
          const ids = await mark([n.id]);
          if (ids.length) {
            setFresh((old) => new Set([...old, ...ids]));
            void qc.invalidateQueries({ queryKey: [...qk.notifications, buyer] });
          }
        } catch {
          setWarning('No se pudo marcar el aviso como leído. Puedes revisar su contenido.');
        }
      }
      await bound.assertCurrent();
      if (current !== visit.current) return;
      if (claim)
        router.push({
          pathname: '/claim/[fulfillmentId]',
          params: { fulfillmentId: claim.fulfillment_id, claimId: claim.id },
        });
      else router.push(link);
    } catch {
      setWarning('No pudimos abrir este aviso con tu cuenta. Actualiza la lista e inténtalo de nuevo.');
    } finally {
      setOpening('');
      waiting.current = false;
    }
  }
  const { mutate: markViewed, isPending: marking, isError: markFailed } = markAll;
  useEffect(() => {
    if (!focused || !unreadVisible || marking || markFailed || opening || unreadOnly) return;
    markViewed(unreadVisible.split(','));
  }, [unreadVisible, marking, markFailed, markViewed, focused, opening, unreadOnly]);

  const sections = useMemo(() => {
    const out: { title: string; data: Notification[] }[] = [];
    for (const n of items ?? []) {
      if (unreadOnly && (n.read_at || fresh.has(n.id))) continue;
      const title = dayBucket(n.created_at);
      const last = out[out.length - 1];
      if (last?.title === title) last.data.push(n);
      else out.push({ title, data: [n] });
    }
    return out;
  }, [items, unreadOnly, fresh]);

  // when every notice comes from demo data one banner says so, instead of a label on each row
  const allTest = !!items?.length && items.every((n) => n.is_test);

  if (q.isError && !q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (waitingForNetwork(q)) return <OfflineState />;
  return (
    <SectionList
      testID="notifications-list"
      sections={sections}
      keyExtractor={(n) => n.id}
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: 40,
        width: '100%',
        maxWidth: 720,
        alignSelf: 'center',
        flexGrow: 1,
      }}
      stickySectionHeadersEnabled={false}
      viewabilityConfig={NOTICE_VIEWABILITY}
      onViewableItemsChanged={onViewableItemsChanged}
      refreshControl={
        <RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={t.colors.brand} />
      }
      ListEmptyComponent={
        q.isLoading ? (
          <View style={{ gap: 10, paddingTop: 16 }}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={68} radius={t.radii.lg} />
            ))}
          </View>
        ) : unreadOnly ? (
          <EmptyState
            icon="bell"
            title="No hay avisos pendientes aquí"
            body={q.hasNextPage ? 'Carga más avisos para revisar los anteriores.' : 'Has leído todos tus avisos.'}
            action="Ver todos"
            onAction={() => setUnread(false)}
          />
        ) : (
          <EmptyState icon="bell" title="Todo al día" body="Aquí verás los avisos de tus pagos, envíos y reclamos." />
        )
      }
      ListHeaderComponent={
        <View style={{ gap: 12, marginTop: 16 }}>
          {items?.length ? (
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[false, true].map((only) => (
                  <ScalePressable
                    key={String(only)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: unreadOnly === only }}
                    onPress={() => setUnread(only)}
                    style={{
                      flex: 1,
                      minHeight: 44,
                      paddingHorizontal: 8,
                      borderRadius: t.radii.pill,
                      backgroundColor: unreadOnly === only ? t.colors.brandSoft : t.colors.surface,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Text variant="label" color={unreadOnly === only ? 'brand' : 'textSecondary'}>
                      {only ? 'Sin leer' : 'Todos'}
                    </Text>
                  </ScalePressable>
                ))}
              </View>
              {unreadLoaded.length ? (
                <Button
                  testID="notifications-mark-loaded"
                  title={
                    unreadLoaded.length === 1
                      ? 'Marcar 1 aviso como leído'
                      : 'Marcar ' + unreadLoaded.length + ' como leídos'
                  }
                  variant="ghost"
                  disabled={!!opening || q.fetchStatus === 'paused'}
                  loading={marking}
                  onPress={() => markViewed(unreadLoaded)}
                />
              ) : null}
            </View>
          ) : null}
          {warning ? (
            <Banner tone="warning" body={warning}>
              <Button
                title="Actualizar"
                variant="ghost"
                onPress={() => {
                  setWarning('');
                  void q.refetch();
                }}
              />
            </Banner>
          ) : null}
          {allTest && !isPrivateCatalogPresentation ? (
            <Banner
              tone="info"
              icon="info"
              body="Estos avisos vienen de pedidos de demostración. Son de prueba y nunca se envían como notificación a tu teléfono."
            />
          ) : null}
          {q.isError && q.data ? (
            <Banner tone="warning" body="No pudimos actualizar tus avisos.">
              <Button
                title="Reintentar"
                variant="ghost"
                onPress={() => (q.isFetchNextPageError ? q.fetchNextPage() : q.refetch())}
              />
            </Banner>
          ) : null}
          {markAll.isError ? (
            <Banner tone="warning" body="No pudimos marcar estos avisos como leídos.">
              <Button
                title="Reintentar"
                variant="ghost"
                loading={markAll.isPending}
                onPress={() => markAll.variables && markViewed(markAll.variables)}
              />
            </Banner>
          ) : null}
        </View>
      }
      ListFooterComponent={
        q.hasNextPage ? (
          <Button
            testID="notifications-more"
            title="Ver más notificaciones"
            variant="secondary"
            loading={q.isFetchingNextPage}
            disabled={q.isFetching}
            onPress={() => q.fetchNextPage()}
            style={{ marginTop: 20 }}
          />
        ) : null
      }
      renderSectionHeader={({ section }) => (
        <Text variant="overline" color="textMuted" style={{ marginTop: 22, marginBottom: 8, marginLeft: 4 }}>
          {section.title}
        </Text>
      )}
      renderItem={({ item: n, index, section }) => (
        <Row
          n={n}
          open={open}
          pending={!!opening}
          opening={opening === n.id}
          isNew={!n.read_at && !fresh.has(n.id)}
          first={index === 0}
          last={index === section.data.length - 1}
          labelTest={!allTest && !isPrivateCatalogPresentation}
        />
      )}
    />
  );
}

function Row({
  n,
  isNew,
  first,
  last,
  labelTest,
  open,
  opening,
  pending,
}: {
  open: (n: Notification) => void;
  opening: boolean;
  pending: boolean;
  n: Notification;
  isNew: boolean;
  first: boolean;
  last: boolean;
  labelTest: boolean;
}) {
  const t = useTheme();
  const meta = KIND[n.kind] ?? { icon: 'bell' as IconName, kind: 'neutral' as Kind };
  const [bg, fg] = swatch(t, meta.kind);
  const to = noticeTarget(n.kind, n.data as Record<string, unknown> | null);
  const store = ((n.data ?? {}) as Record<string, string>).audience === 'store';
  return (
    <ScalePressable
      testID={`notification-${n.id}`}
      scaleTo={to ? 0.99 : 1}
      disabled={!to || pending}
      accessibilityRole={to ? 'link' : undefined}
      accessibilityLabel={`${isNew ? 'Nueva. ' : ''}${n.title}. ${n.body}`}
      onPress={() => to && open(n)}
      style={{
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 14,
        backgroundColor: t.colors.surface,
        borderTopLeftRadius: first ? t.radii.lg : 0,
        borderTopRightRadius: first ? t.radii.lg : 0,
        borderBottomLeftRadius: last ? t.radii.lg : 0,
        borderBottomRightRadius: last ? t.radii.lg : 0,
        borderWidth: 1,
        borderTopWidth: first ? 1 : 0,
        borderColor: t.colors.border,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={meta.icon} size={19} color={fg} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text variant="label" style={{ flex: 1, fontFamily: isNew ? 'PlusJakartaSans_700Bold' : undefined }}>
            {n.title}
          </Text>

          {isNew ? (
            <View
              accessibilityElementsHidden
              style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.colors.brand }}
            />
          ) : null}
        </View>
        <Text variant="bodySmall" color="textSecondary">
          {n.body}
        </Text>
        <Text variant="caption" color="textMuted">
          {opening ? 'Abriendo…' : timeAgo(n.created_at)}
        </Text>
        {(labelTest && n.is_test) || store ? (
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
            {labelTest && n.is_test ? <Badge label="Prueba · datos de demostración" tone="muted" /> : null}
            {store ? (
              <Text color="brand" variant="caption">
                Para tu tienda · Abre el panel para gestionarlo.
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
      {to ? (
        <View style={{ alignSelf: 'center' }}>
          <Icon name="chevron-right" size={16} color={t.colors.textMuted} />
        </View>
      ) : null}
      {!last ? (
        <View
          style={{
            position: 'absolute',
            left: 66,
            right: 0,
            bottom: 0,
            height: StyleSheet.hairlineWidth,
            backgroundColor: t.colors.border,
          }}
        />
      ) : null}
    </ScalePressable>
  );
}
