import {
  reviewChoices,
  reportLabels,
  reviewReasons,
  reviewProblem,
  reviewControlKey,
  type UgcTarget,
  type UgcReason,
  type UgcBlock,
} from '@kora/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, usePathname, useGlobalSearchParams } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { ReviewItem } from '@/components/reviews/Reviews';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Divider } from '@/components/ui/Layout';
import { ScalePressable } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { Banner } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/lib/auth';
import { authTarget } from '@/lib/auth-navigation';
import { useOnline } from '@/lib/query';
import { reviewActions, clearReviewVisibility } from '@/lib/review-actions';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme';
import { ReviewMenuContext, type ContentChoice, type ReviewPanel } from './ReviewMenu';

type Active = { panel: ReviewPanel; actor: string | null; path: string; back: string };

// Keep a single sheet above both lists. Reloading a blocked review unmounts
// its original row; this confirmation must survive, but never across accounts.
export function ReviewMenuProvider({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth();
  const path = usePathname();
  const { variant } = useGlobalSearchParams<{ variant?: string | string[] }>();
  const actor = user?.id ?? null;
  const [active, setActive] = useState<Active | null>(null);
  const visible = ready && active && active.path === path && active.actor === actor;
  if (active && !visible) setActive(null);
  function open(panel: ReviewPanel) {
    if (!ready) return;
    const back = path + (typeof variant === 'string' ? '?variant=' + encodeURIComponent(variant) : '');
    setActive({ panel, path, actor, back });
  }
  return (
    <ReviewMenuContext.Provider value={open}>
      {children}
      {visible && <ReviewDialog active={active} close={() => setActive(null)} />}
    </ReviewMenuContext.Provider>
  );
}
function Option({
  title,
  note,
  id,
  icon,
  checked,
  disabled,
  onPress,
}: {
  title: string;
  note?: string;
  id?: string;
  icon?: IconName;
  checked?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <ScalePressable
      testID={id}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={checked ? title + ', seleccionado' : undefined}
      accessibilityState={{ disabled }}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={{
        minHeight: checked === undefined ? 52 : 44,
        paddingVertical: checked === undefined ? 10 : 7,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {icon && <Icon name={icon} color={t.colors.brand} size={19} />}
      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="label">{title}</Text>
        {note && (
          <Text variant="caption" color="textSecondary">
            {note}
          </Text>
        )}
      </View>
      {checked === undefined ? (
        <Icon name="chevron-right" size={17} color={t.colors.textSecondary} />
      ) : checked ? (
        <Icon name="circle-check" size={21} color={t.colors.brand} />
      ) : (
        <View
          style={{
            width: 18,
            height: 18,
            borderRadius: 9,
            borderWidth: 1.5,
            borderColor: t.colors.textSecondary,
            marginHorizontal: 1.5,
          }}
        />
      )}
    </ScalePressable>
  );
}

function ReviewDialog({ active, close }: { active: Active; close: () => void }) {
  const { actor, panel, back } = active;
  const qc = useQueryClient();
  const t = useTheme(),
    online = useOnline();
  const [content, inspect] = useState<ContentChoice | null>(panel.kind === 'content' ? panel : null);
  const [target, setTarget] = useState<UgcTarget | 'block' | null>(null);
  const [selected, select] = useState<UgcBlock | null>(null);
  const [done, setDone] = useState<'hidden' | 'received' | 'unblocked' | 'unknown' | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState<UgcReason | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [detail, setDetail] = useState('');
  const latch = useRef(false);
  const choice = content && reviewChoices(content.review, content.source);
  const q = useQuery({
    queryKey: reviewControlKey(actor ?? ''),
    enabled:
      !!actor &&
      (!!content || panel.kind === 'blocks') &&
      done !== 'hidden' &&
      done !== 'received' &&
      done !== 'unknown',
    staleTime: 0,
    gcTime: 0,
    retry: false,
    queryFn: () => reviewActions.blocks(actor!),
  });
  const saved =
    actor && content && target && target !== 'block'
      ? reviewActions.pending(actor, content.review.id, target)
      : undefined;
  const disabled = !online || busy || !q.isSuccess || q.fetchStatus !== 'idle';

  function pick(next: typeof target) {
    if (latch.current) return;
    const pending =
      actor && content && next && next !== 'block' ? reviewActions.pending(actor, content.review.id, next) : null;
    setError('');
    setTarget(next);
    setReason(pending?.reason ?? null);
    setDetail(pending?.detail ?? '');
    setChoosing(false);
  }
  function backStep() {
    if (busy || latch.current) return;
    if (done === 'hidden' || done === 'received' || done === 'unknown') {
      close();
      return;
    }
    setError('');
    if (choosing) setChoosing(false);
    else if (selected) select(null);
    else if (target) pick(null);
    else if (content && panel.kind === 'store') inspect(null);
    else close();
  }
  async function apply() {
    if (!actor || latch.current || disabled) return;
    if (!selected && (!content || !target || (!reason && target !== 'block'))) return;
    latch.current = true;
    setBusy(true);
    setError('');
    setDone(null);
    try {
      if (selected) {
        await reviewActions.unblock(actor, selected);
        setDone('unblocked');
      } else if (content && target === 'block') {
        await reviewActions.block(actor, content.review, content.source);
        setDone('hidden');
      } else if (content && reason && target && target !== 'block') {
        await reviewActions.report(actor, content.review, target, { reason, detail });
        setDone('received');
      }
    } catch (e) {
      if (target === 'block') setDone('unknown');
      setError(reviewProblem(e, selected ? 'unblock' : target === 'block' ? 'block' : 'report'));
    } finally {
      if (selected || target === 'block') {
        select(null);
        clearReviewVisibility(qc, actor);
      }
      setBusy(false);
      latch.current = false;
    }
  }
  function navigate(where: 'auth' | 'settings') {
    close();
    if (where === 'auth') router.push(authTarget('/sign-in', back));
    else router.push('/settings');
  }
  const identifier = content ? 'review-options' : panel.kind === 'store' ? 'store-review-list' : 'review-blocks';
  const title =
    done === 'unknown'
      ? 'Revisa tus bloqueos'
      : done === 'hidden'
        ? 'Bloqueo aplicado'
        : done === 'received'
          ? 'Denuncia recibida'
          : selected
            ? 'Retirar bloqueo'
            : choosing
              ? 'Motivo de la denuncia'
              : target === 'block'
                ? choice?.block
                : target
                  ? reportLabels[target]
                  : content
                    ? 'Opciones'
                    : panel.kind === 'blocks'
                      ? 'Bloqueos de opiniones'
                      : 'Opiniones';
  const again = (
    <Button
      full
      variant="secondary"
      title="Volver a intentar"
      onPress={() => void q.refetch()}
      disabled={!online || q.isFetching}
    />
  );
  const failure = error ? <Banner tone="warning" body={error} /> : null;
  const context = content && (
    <View style={{ padding: 12, gap: 4, borderRadius: t.radii.md, backgroundColor: t.colors.surfaceSunken }}>
      <Text variant="label" numberOfLines={2}>
        {content.source === 'reply' ? 'Respuesta de ' : 'Opinión de '}
        {content.name}
      </Text>
      <Text variant="bodySmall" color="textSecondary" numberOfLines={2}>
        {(content.source === 'reply' ? content.review.reply_body : content.review.body) || 'Solo calificación'}
      </Text>
    </View>
  );
  const cancel = <Button full variant="ghost" title="Cancelar" disabled={busy} onPress={backStep} />;
  let body: ReactNode, footer: ReactNode;
  if (done === 'unknown') {
    body = (
      <>
        {failure}
        <Option title="Gestionar bloqueos" icon="eye-off" onPress={() => navigate('settings')} />
      </>
    );
    footer = <Button full title="Listo" onPress={close} />;
  } else if (done === 'received' || done === 'hidden') {
    body = (
      <>
        <Banner
          tone="success"
          icon="circle-check"
          body={
            done === 'received'
              ? 'MAYAMI recibió tu denuncia. Gracias por ayudarnos a cuidar la comunidad.'
              : content?.source === 'reply'
                ? 'Ya no verás las respuestas de esta tienda.'
                : 'Ya no verás las opiniones de esta persona.'
          }
        />
        {done === 'hidden' && <Option title="Gestionar bloqueos" icon="eye-off" onPress={() => navigate('settings')} />}
      </>
    );
    footer = <Button full title="Listo" onPress={close} />;
  } else if (panel.kind === 'store' && !content) {
    // Reuse the current sheet when moving from the store list to an opinion.
    body = (
      <ReviewMenuContext.Provider
        value={(p) => {
          if (p.kind === 'content') inspect(p);
        }}
      >
        <Text variant="title">Lo que dicen sus compradores</Text>
        {panel.reviews.map((review, i) => (
          <View key={review.id} style={{ gap: 14 }}>
            {i > 0 && <Divider />}
            <ReviewItem review={review} showProduct storeName={panel.name} />
          </View>
        ))}
      </ReviewMenuContext.Provider>
    );
    footer = <Button full title="Ver productos" variant="secondary" onPress={close} />;
  } else if (!actor) {
    body = (
      <>
        {context}
        <Text color="textSecondary">Inicia sesión para denunciar contenido o bloquear a quien lo publicó.</Text>
      </>
    );
    footer = <Button full title="Iniciar sesión" testID="review-access" onPress={() => navigate('auth')} />;
  } else if (!online || q.fetchStatus === 'paused') {
    body = <Banner tone="warning" icon="wifi-off" body="Vuelve a conectarte para continuar." />;
  } else if (q.isError || !q.data) {
    body = (
      <>
        {failure}
        {q.isError ? (
          <Banner tone="warning" body={reviewProblem(q.error, 'status')}>
            {again}
          </Banner>
        ) : (
          <Text color="textSecondary">Consultando opciones…</Text>
        )}
      </>
    );
  } else if (panel.kind === 'blocks') {
    body = selected ? (
      <>
        <Text variant="label">{selected.label}</Text>
        <Text color="textSecondary">
          {selected.kind === 'store'
            ? 'Volverás a ver las respuestas de esta tienda.'
            : 'Volverás a ver las opiniones de esta persona.'}
        </Text>
      </>
    ) : (
      <>
        {done === 'unblocked' && <Banner tone="success" icon="circle-check" body="Bloqueo retirado." />}
        {failure}
        {q.data.length ? (
          <>
            <Text variant="bodySmall" color="textSecondary">
              Elige un bloqueo para volver a ver las opiniones o respuestas.
            </Text>
            <View>
              {q.data.map((row, i) => (
                <View key={row.id}>
                  {i > 0 && <Divider />}
                  <Option
                    title={row.label}
                    note={row.kind === 'store' ? 'Respuestas de tienda' : 'Opiniones de comprador'}
                    icon={row.kind === 'store' ? 'store' : 'user'}
                    disabled={disabled}
                    id={'review-unblock-' + row.id}
                    onPress={() => {
                      setError('');
                      setDone(null);
                      select(row);
                    }}
                  />
                </View>
              ))}
            </View>
          </>
        ) : (
          <>
            <Text variant="label">No tienes bloqueos de opiniones.</Text>
            <Text variant="bodySmall" color="textSecondary">
              Puedes bloquear autores o respuestas desde las opciones de cada opinión.
            </Text>
          </>
        )}
      </>
    );
    footer = selected ? (
      <>
        <Button title="Retirar bloqueo" full loading={busy} disabled={disabled} onPress={apply} />
        {cancel}
      </>
    ) : (
      <Button full variant="secondary" title="Listo" onPress={close} />
    );
  } else if (content && choice) {
    if (!target) {
      body = (
        <>
          {context}
          <View>
            <Option title={reportLabels[choice.source]} icon="message-circle" onPress={() => pick(choice.source)} />
            <Divider />
            <Option title={reportLabels[choice.author]} icon="circle-alert" onPress={() => pick(choice.author)} />
            <Divider />
            <Option title={choice.block} icon="eye-off" onPress={() => pick('block')} />
          </View>
        </>
      );
      if (panel.kind === 'store')
        footer = <Button full variant="ghost" onPress={backStep} title="Volver a las opiniones" />;
    } else if (target === 'block') {
      body = (
        <>
          {context}
          <Text color="textSecondary">{choice.description} Podrás deshacerlo en los ajustes de tu cuenta.</Text>
          {failure}
        </>
      );
      footer = (
        <>
          <Button full title={choice.block} disabled={disabled} onPress={apply} loading={busy} />
          {cancel}
        </>
      );
    } else if (choosing) {
      body = (
        <View>
          {reviewReasons.map(([value, label], index) => (
            <View key={value}>
              {index > 0 && <Divider />}
              <Option
                id={'review-reason-' + value}
                title={label}
                checked={value === reason}
                onPress={() => {
                  setReason(value);
                  setChoosing(false);
                }}
              />
            </View>
          ))}
        </View>
      );
      footer = <Button full variant="ghost" onPress={backStep} title="Volver a la denuncia" />;
    } else {
      body = (
        <>
          {failure ??
            (saved && !busy ? (
              <Banner tone="warning" body="Quedó un envío sin confirmar. Puedes reintentar la misma denuncia." />
            ) : null)}
          {context}
          {saved ? (
            <View testID="review-summary" style={{ gap: 4 }}>
              <Text variant="label">{reviewReasons.find(([value]) => value === saved.reason)?.[1]}</Text>
              {saved.detail && (
                <Text variant="bodySmall" color="textSecondary">
                  {saved.detail}
                </Text>
              )}
            </View>
          ) : (
            <>
              <View>
                <Text variant="label">Motivo</Text>
                <Option
                  id="review-reason"
                  title={reviewReasons.find(([val]) => reason === val)?.[1] ?? 'Elige un motivo'}
                  icon="circle-alert"
                  disabled={busy}
                  onPress={() => setChoosing(true)}
                />
              </View>
              <TextField
                label="Detalles (opcional)"
                multiline
                maxLength={1000}
                testID="review-detail"
                value={detail}
                editable={!busy}
                onChangeText={setDetail}
                placeholder="¿Qué sucedió?"
                helper={'Evita datos personales · ' + detail.length + '/1000'}
              />
            </>
          )}
        </>
      );
      footer = (
        <>
          <Button
            testID="send-report"
            title={saved ? 'Reintentar envío' : 'Enviar denuncia'}
            full
            loading={busy}
            disabled={disabled || !reason}
            onPress={apply}
          />
          {cancel}
        </>
      );
    }
  }
  return (
    <Sheet
      title={title}
      step={title + (error ? '-error' : '')}
      visible
      testID={identifier}
      onClose={backStep}
      dismissible={!busy}
      footer={footer}
    >
      <View style={{ gap: 14, paddingTop: 4 }}>{body}</View>
    </Sheet>
  );
}
