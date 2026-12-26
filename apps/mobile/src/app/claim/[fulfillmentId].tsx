import {
  buyerCaseView,
  buyerConversation,
  caseFromNotification,
  caseIsActive,
  caseUnknown,
  interventionAvailable,
  replyDeadline,
  submitBuyerCase,
  validClaimReason,
  validClaimText,
  reconcileBuyerText,
  type BuyerCaseIntent,
  type BuyerCaseView,
  type BuyerMessage,
} from '@kora/api';
import { CLAIM_REASON_LABEL } from '@kora/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, router, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RadioRow } from '@/components/checkout/Rows';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Card, Divider } from '@/components/ui/Layout';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { Banner, EmptyState, OfflineState, waitingForNetwork } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ParticipationRules, useParticipationRules, policyKey } from '@/components/community/ParticipationRules';
import { brand } from '@/lib/brand';
import { CLAIM_STATUS as STATUS } from '@/lib/claims';
import { shortDateTime } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { apiForActor } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/theme';
import { ScreenErrorBoundary } from '@/components/ErrorBoundary';

export const ErrorBoundary = ScreenErrorBoundary;
export default function ClaimScreen() {
  const { user, ready } = useAuth();
  const { fulfillmentId, claimId } = useLocalSearchParams<{ fulfillmentId: string; claimId?: string }>();
  if (!ready) return <Skeleton height={90} />;
  if (!user)
    return (
      <EmptyState
        icon="message-circle"
        title="Inicia sesión para ver tus reclamos"
        action="Iniciar sesión"
        onAction={() => router.push('/sign-in')}
      />
    );
  if (typeof fulfillmentId !== 'string' || (claimId !== undefined && typeof claimId !== 'string'))
    return <Unavailable />;
  return (
    <Support
      key={user.id + '/' + fulfillmentId + '/' + (claimId ?? '')}
      buyer={user.id}
      source={fulfillmentId}
      initial={claimId ?? ''}
    />
  );
}

function Unavailable() {
  return (
    <EmptyState
      icon="message-circle"
      title="No encontramos esta entrega en tu cuenta"
      action="Ver mis pedidos"
      onAction={() => router.replace('/orders')}
    />
  );
}
type Attempt = { seen: BuyerCaseView; intent: BuyerCaseIntent; before: BuyerMessage[] };
type Decision = 'block' | 'escalate' | null;
function Support({ buyer, source, initial }: { buyer: string; source: string; initial: string }) {
  const t = useTheme(),
    qc = useQueryClient(),
    navigation = useNavigation(),
    insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null),
    sending = useRef(false),
    leaving = useRef(false);
  const [selected, choose] = useState(initial);
  const [creating, create] = useState(false);
  const [showHistory, history] = useState(false);
  const [showOptions, options] = useState(false);
  const [text, write] = useState('');
  const [saved, save] = useState('');
  const [reason, select] = useState('');
  const [decision, ask] = useState<Decision>(null);
  const [discard, setDiscard] = useState<{ leave: () => void } | null>(null);
  const [note, showNote] = useState('');
  const [checking, check] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const dirty = !!reason || !!text.trim() || !!saved;
  const auto = !dirty && !decision && !checking && !discard;
  const settings = { staleTime: 0, gcTime: 0, retry: false, refetchOnWindowFocus: auto, refetchOnReconnect: auto };
  const view = useQuery({
    ...settings,
    queryKey: ['buyer-delivery', buyer, source, initial],
    refetchInterval: (q) =>
      auto && q.state.data?.current && caseIsActive(q.state.data.current.status) ? 30_000 : false,
    queryFn: async () => {
      const session = await apiForActor(buyer);
      const match = initial ? await caseFromNotification(session, buyer, initial) : null;
      const delivery = source === 'aviso' && match ? match.fulfillment_id : source;
      if (match && match.fulfillment_id !== delivery) throw new Error('No encontramos esta entrega en tu cuenta.');
      const record = await buyerCaseView(session, buyer, delivery, match?.order_id);
      if (match && !record.cases.some((c) => c.id === match.id))
        throw new Error('No encontramos esta entrega en tu cuenta.');
      return record;
    },
  });
  const record = view.data;
  const current = record?.current;
  const item = selected ? record?.cases.find((c) => c.id === selected) : current;
  const composing = !!record?.canOpen && (creating || !current) && (!selected || !!item);
  const active = !!item && !composing && item.id === current?.id && caseIsActive(item.status);
  const messages = useQuery({
    ...settings,
    enabled: !!item && !composing,
    queryKey: ['buyer-conversation', buyer, item?.id],
    refetchInterval: active && auto ? 30_000 : false,
    queryFn: async () => buyerConversation(await apiForActor(buyer), item!, buyer),
  });
  const controls = messages.data?.controls;
  const policy = useParticipationRules(buyer, active || composing);
  const hours = useQuery({
    queryKey: ['response-window', buyer],
    enabled: active && item?.status === 'open',
    retry: false,
    queryFn: async () => {
      const b = await apiForActor(buyer);
      const value = await b.api.claims.responseHours();
      await b.assertCurrent();
      return value;
    },
  });
  const deadline = active && item.status === 'open' ? replyDeadline(item.created_at, hours.data) : null;
  const escalate = active && interventionAvailable(item, hours.data, now);
  useEffect(() => {
    if (deadline === null || deadline <= now) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(100, Math.min(deadline - Date.now() + 50, 60_000)));
    return () => clearTimeout(timer);
  }, [deadline, now]);
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['delivery-cases', buyer, record?.order.id] }),
      qc.invalidateQueries({ queryKey: ['buyer-conversation', buyer] }),
      qc.invalidateQueries({ queryKey: policyKey(buyer) }),
      view.refetch(),
    ]);
    setNow(Date.now());
  };
  const clear = () => {
    write('');
    select('');
    choose('');
    create(false);
    options(false);
    history(false);
    policy.setAgreed(null);
  };
  const top = () => requestAnimationFrame(() => scroll.current?.scrollTo({ y: 0, animated: false }));
  const action = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async ({ seen, intent }: Attempt) => submitBuyerCase(await apiForActor(buyer), seen, intent),
    onSuccess: async (_, attempt) => {
      const type = attempt.intent.type;
      clear();
      ask(null);
      showNote(
        type === 'open'
          ? 'Recibimos tu reclamo.'
          : type === 'message'
            ? 'Mensaje enviado.'
            : type === 'escalate'
              ? 'MAYAMI recibió tu solicitud de intervención.'
              : 'Preferencia de contacto actualizada.',
      );
      await refresh();
      haptics.success();
      if (type === 'message') requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: false }));
      else top();
    },
    onError: () => {
      ask(null);
      haptics.warning();
      showNote('');
    },
    onSettled: () => {
      sending.current = false;
    },
  });
  const busy = action.isPending || checking;
  const paused =
    view.fetchStatus === 'paused' || messages.fetchStatus === 'paused' || policy.q.fetchStatus === 'paused';
  const ready =
    !busy &&
    !!record &&
    !view.isFetching &&
    view.isSuccess &&
    !action.error &&
    !paused &&
    (composing || (active && !!controls && messages.isSuccess && !messages.isFetching));
  const canSend =
    ready && !saved && validClaimText(text, composing) && (!composing || validClaimReason(reason)) && policy.ready;
  const apply = (intent: BuyerCaseIntent) => {
    if (!record || !ready || sending.current || leaving.current) return;
    sending.current = true;
    action.mutate({ seen: record, intent, before: messages.data?.messages ?? [] });
  };
  const send = () => {
    if (!canSend) return;
    if (composing) apply({ type: 'open', text, reason, agreed: policy.agreed });
    else if (controls) apply({ type: 'message', text, controls, agreed: policy.agreed });
  };
  const recover = async () => {
    if (!action.variables || sending.current || busy) return;
    check(true);
    try {
      const { seen, intent, before } = action.variables;
      const session = await apiForActor(buyer);
      const latest = await buyerCaseView(session, buyer, seen.delivery.id, seen.order.id);
      if (intent.type === 'open' || intent.type === 'message') {
        const after = latest.current ? (await buyerConversation(session, latest.current, buyer)).messages : [];
        const result = reconcileBuyerText(seen, latest, intent, before, after);
        if (result !== 'review') {
          if (result === 'changed' || intent.text.trim() !== text.trim()) save(text);
          clear();
          showNote(
            result === 'found'
              ? 'Tu mensaje ya figura en el historial. No tienes que enviarlo otra vez.'
              : 'El reclamo cambió. Conservamos tu texto para que puedas copiarlo.',
          );
        } else if (action.error?.message === caseUnknown)
          showNote('No encontramos un mensaje nuevo con ese texto. Comprueba el historial antes de volver a enviar.');
      }
      await refresh();
      action.reset();
      top();
    } catch {
      showNote('No pudimos actualizar el historial. Conservamos tu texto.');
      top();
    } finally {
      check(false);
    }
  };
  usePreventRemove(busy || dirty, ({ data }) => {
    if (leaving.current) {
      navigation.dispatch(data.action);
      return;
    }
    if (sending.current || busy) return;
    setDiscard({
      leave: () => {
        leaving.current = true;
        navigation.dispatch(data.action);
      },
    });
  });
  if (waitingForNetwork(view) && !record) return <OfflineState />;
  if (view.isPending)
    return (
      <View style={{ padding: 16, gap: 14 }}>
        <Skeleton height={68} />
        <Skeleton height={130} />
      </View>
    );
  if (!record) {
    return view.error?.message?.includes('en tu cuenta') ? (
      <Unavailable />
    ) : (
      <EmptyState
        title="No pudimos comprobar la entrega"
        body="Comprueba tu conexión y actualiza esta pantalla."
        action="Reintentar"
        onAction={() => view.refetch()}
      />
    );
  }
  const title = composing ? 'Reportar un problema' : item ? 'Reclamo ' + item.number : 'Ayuda con tu entrega';
  const blocked = controls?.blocked;
  const phase = item ? STATUS[item.status] : null;
  const controlsLocked = busy || dirty || action.isError;
  const canCompose = composing || (active && messages.isSuccess);
  const locked = busy || action.isError;
  const store = record.delivery.stores?.name || 'Tienda';
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: t.colors.background }}
    >
      <Stack.Screen options={{ title }} />
      <ScrollView
        ref={scroll}
        testID={composing ? 'claim-form' : item ? 'claim-thread' : 'claim-unavailable'}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Math.max(insets.bottom, 14) + 20,
          gap: 14,
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text variant="caption" color="textSecondary">
              Pedido {record.order.number}
            </Text>
            <Text variant="subtitle">{store}</Text>
          </View>
          <IconButton
            icon="refresh-cw"
            label="Actualizar entrega"
            disabled={controlsLocked || view.isFetching || messages.isFetching}
            onPress={() => void refresh()}
          />
        </View>
        {note ? <Banner body={note} /> : null}
        {view.isError ? (
          <Banner tone="warning" body="No pudimos actualizar esta entrega.">
            <Button title="Reintentar" variant="ghost" onPress={() => view.refetch()} />
          </Banner>
        ) : null}
        {saved ? (
          <Card>
            <Text selectable>{saved}</Text>
            <Button title="Descartar este texto" variant="ghost" onPress={() => save('')} />
          </Card>
        ) : null}
        {composing ? (
          <>
            <Text variant="subtitle">¿Qué pasó con tu entrega?</Text>
            <Card padded={false}>
              {Object.entries(CLAIM_REASON_LABEL).map(([id, label], i) => (
                <View key={id}>
                  {i ? <Divider inset={16} /> : null}
                  <RadioRow
                    title={label}
                    testID={'claim-reason-' + id}
                    selected={id === reason}
                    disabled={locked}
                    onPress={() => select(id)}
                  />
                </View>
              ))}
            </Card>
            <Text variant="bodySmall" color="textSecondary">
              La tienda y MAYAMI podrán revisar el problema. Si el contacto está bloqueado, tu mensaje llegará solo a
              MAYAMI.
            </Text>
          </>
        ) : item ? (
          <>
            <Card style={{ gap: 8 }}>
              {phase ? <Badge testID="claim-status" tone={phase.tone} label={phase.label} /> : null}
              <Text variant="label">{CLAIM_REASON_LABEL[item.reason] ?? 'Otro motivo'}</Text>
              <Text color="textSecondary" variant="caption">
                {shortDateTime(item.created_at)}
              </Text>
              {record.cases.length > 1 ? (
                <Button
                  title={showHistory ? 'Cerrar historial' : 'Cambiar de conversación'}
                  variant="ghost"
                  disabled={controlsLocked}
                  onPress={() => history(!showHistory)}
                />
              ) : null}
              {showHistory
                ? record.cases.map((row) => (
                    <RadioRow
                      key={row.id}
                      title={row.number}
                      subtitle={STATUS[row.status]?.label}
                      disabled={controlsLocked}
                      selected={item.id === row.id}
                      onPress={() => {
                        choose(row.id);
                        history(false);
                        options(false);
                        showNote('');
                      }}
                    />
                  ))
                : null}
            </Card>
            {messages.isPending && !paused ? <Skeleton height={72} /> : null}
            {messages.error ? (
              <Banner tone="warning" body="No pudimos cargar la conversación completa.">
                <Button title="Reintentar" variant="ghost" onPress={() => messages.refetch()} />
              </Banner>
            ) : null}
            {messages.isSuccess
              ? messages.data.messages.map((m) => <Bubble key={m.id} message={m} store={store} />)
              : null}
            {item.resolution ? (
              <Banner
                title="Resolución"
                tone={item.status === 'resolved' ? 'success' : 'info'}
                body={item.resolution}
              />
            ) : null}
            {active && messages.isSuccess && controls ? (
              <View style={{ gap: 6 }}>
                {deadline !== null && !escalate ? (
                  <Text color="textSecondary" variant="bodySmall">
                    La tienda tiene hasta el {shortDateTime(new Date(deadline).toISOString())} para responder. Después
                    podrás pedir que MAYAMI intervenga.
                  </Text>
                ) : null}
                {item.status === 'open' && hours.isError ? (
                  <Button variant="ghost" title="Consultar el plazo de respuesta" onPress={() => hours.refetch()} />
                ) : null}
                {item.status === 'escalated' ? (
                  <Text color="textSecondary" variant="bodySmall">
                    El equipo de MAYAMI está revisando tu caso. Puedes agregar más información aquí.
                  </Text>
                ) : null}
                {escalate ? (
                  <Button
                    testID="claim-escalate"
                    title="Pedir que MAYAMI intervenga"
                    icon="shield-check"
                    variant="secondary"
                    disabled={!ready || dirty}
                    onPress={() => ask('escalate')}
                  />
                ) : null}
                {controls.enabled ? (
                  <Button
                    testID="claim-options"
                    title="Opciones de contacto"
                    variant="ghost"
                    onPress={() => options(!showOptions)}
                  />
                ) : null}
                {showOptions && controls.enabled ? (
                  <Card style={{ gap: 6 }}>
                    <Text variant="bodySmall" color="textSecondary">
                      Controla los mensajes directos entre esta tienda y tu cuenta.
                    </Text>
                    <Button
                      testID="claim-block"
                      title={controls.own_block ? 'Retirar mi bloqueo' : 'Bloquear contacto'}
                      variant="secondary"
                      disabled={!ready || dirty}
                      onPress={() => ask('block')}
                    />
                  </Card>
                ) : null}
                {blocked ? (
                  <Banner body="El contacto directo está bloqueado. Solo MAYAMI recibirá tu mensaje." />
                ) : null}
              </View>
            ) : null}
            {!active && current && current.id !== item.id ? (
              <Button title="Ver reclamo más reciente" disabled={controlsLocked} onPress={() => choose(current.id)} />
            ) : null}
            {!active && record.canOpen ? (
              <Button
                title="Reportar otro problema"
                disabled={controlsLocked}
                onPress={() => {
                  create(true);
                  showNote('');
                  top();
                }}
              />
            ) : null}
          </>
        ) : (
          <Banner body="Esta entrega todavía no admite reclamos. Consulta el estado en tu pedido." />
        )}
        {canCompose ? (
          <View style={{ gap: 8 }}>
            <TextField
              testID={composing ? 'claim-description' : 'claim-message'}
              label={composing ? 'Describe el problema' : blocked ? 'Mensaje para MAYAMI' : 'Tu mensaje'}
              value={text}
              onChangeText={(value) => {
                write(value);
                showNote('');
              }}
              editable={!locked}
              maxLength={2000}
              multiline
              style={{ minHeight: 96, textAlignVertical: 'top' }}
              helper={
                (composing ? 'Mínimo 10 caracteres. ' : '') + 'Evita incluir datos personales. ' + text.length + '/2000'
              }
            />
            <ParticipationRules rules={policy} locked={locked} />
          </View>
        ) : null}
        {paused ? <Banner tone="warning" body="Sin conexión. Podrás continuar al reconectarte." /> : null}
        {action.error ? (
          <Banner tone="warning" body={action.error.message}>
            <Button
              testID="claim-recover"
              title="Revisar estado"
              variant="secondary"
              disabled={busy || paused}
              loading={checking}
              onPress={() => void recover()}
            />
          </Banner>
        ) : null}
        {canCompose ? (
          <Button
            testID={composing ? 'claim-submit' : 'claim-send'}
            title={composing ? 'Enviar reclamo' : 'Enviar mensaje'}
            disabled={!canSend}
            loading={action.isPending && !decision}
            onPress={send}
            full
          />
        ) : null}
        {creating && !dirty ? (
          <Button variant="ghost" title="Volver a la conversación" disabled={locked} onPress={() => create(false)} />
        ) : null}
        {!composing && !active && !dirty ? (
          <Button
            variant="ghost"
            title="Ver pedido"
            onPress={() => router.replace({ pathname: '/orders/[id]', params: { id: record.order.id } })}
          />
        ) : null}
      </ScrollView>
      <ConfirmSheet
        visible={!!decision}
        testID={decision === 'block' ? 'claim-contact' : 'claim-escalate'}
        title={
          decision === 'block'
            ? controls?.own_block
              ? 'Retirar mi bloqueo'
              : 'Bloquear contacto'
            : 'Pedir intervención'
        }
        body={
          decision === 'block'
            ? controls?.own_block
              ? 'Volverás a recibir mensajes de esta tienda si ninguna otra parte mantiene un bloqueo. Los mensajes privados anteriores seguirán siendo privados.'
              : 'Se detendrá el contacto directo con esta tienda en todos tus reclamos. Podrás seguir enviando información a MAYAMI.'
            : 'El equipo de MAYAMI revisará la conversación y lo ocurrido con tu entrega. Recibirás una notificación cuando haya novedades.'
        }
        confirm={decision === 'block' ? (controls?.own_block ? 'Retirar bloqueo' : 'Bloquear') : 'Pedir intervención'}
        danger={decision === 'block' && !controls?.own_block}
        loading={busy && !!decision}
        onClose={() => ask(null)}
        onConfirm={() => {
          if (!controls || !decision) return;
          apply(
            decision === 'block'
              ? { type: 'block', blocked: !controls.own_block, controls }
              : { type: 'escalate', controls },
          );
        }}
      />
      <ConfirmSheet
        visible={!!discard}
        testID="claim-discard"
        title="¿Salir sin guardar?"
        body="Perderás el mensaje que todavía no enviaste."
        confirm="Descartar"
        cancel="Seguir aquí"
        onClose={() => setDiscard(null)}
        onConfirm={() => discard?.leave()}
      />
    </KeyboardAvoidingView>
  );
}

function Bubble({ message: m, store }: { message: BuyerMessage; store: string }) {
  const t = useTheme();
  const mine = m.author_role === 'buyer';
  const who = mine ? 'Tú' : m.author_role === 'admin' ? `Equipo de ${brand.name}` : store;
  const bg = mine ? t.colors.brandSoft : m.author_role === 'admin' ? t.colors.accentSoft : t.colors.surface;
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '86%', gap: 4 }} testID={`claim-msg-${m.id}`}>
      <Text
        variant="caption"
        color="textMuted"
        style={{ alignSelf: mine ? 'flex-end' : 'flex-start', marginHorizontal: 4 }}
      >
        {who} · {shortDateTime(m.created_at)}
      </Text>
      <View
        style={{
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 18,
          borderBottomRightRadius: mine ? 6 : 18,
          borderBottomLeftRadius: mine ? 18 : 6,
          backgroundColor: bg,
          borderWidth: mine ? 0 : 1,
          borderColor: t.colors.border,
        }}
      >
        <Text selectable>{m.body}</Text>
        {m.audience === 'buyer_admin' ? (
          <Text variant="caption" color="textSecondary">
            Solo tú y MAYAMI
          </Text>
        ) : null}
      </View>
    </View>
  );
}
