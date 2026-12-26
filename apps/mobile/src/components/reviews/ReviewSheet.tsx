import { variantDisplayTitle } from '@kora/core';
import {
  canEditReview,
  changedRating,
  currentRating,
  editDeadline,
  matchesReview,
  ratingAllowed,
  ratingPresent,
  writeRating,
  type PurchaseRating,
  type OrderItem,
  type ReviewWrite,
} from '@kora/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { ProductImage } from '@/components/catalog/ProductImage';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { Banner } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ParticipationRules, useParticipationRules, policyKey } from '@/components/community/ParticipationRules';
import { haptics } from '@/lib/haptics';
import { qk } from '@/lib/query';
import { apiForActor } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { shortDateTime } from '@/lib/format';
import { StarInput } from './Reviews';

type Props = {
  item: OrderItem | null;
  existing?: PurchaseRating;
  orderId: string;
  onClose: () => void;
  onSaved?: (status: PurchaseRating['status']) => void;
};
export function ReviewSheet(props: Props) {
  const { user } = useAuth();
  if (!props.item || !user || props.item.order_id !== props.orderId) return null;
  return <Opinion key={user.id + '/' + props.item.id} {...props} buyer={user.id} item={props.item} />;
}
function Opinion({ item, buyer, orderId, existing, onClose, onSaved }: Props & { item: OrderItem; buyer: string }) {
  const qc = useQueryClient();
  const policy = useParticipationRules(buyer, true);
  const [previous, setPrevious] = useState(existing);
  const [rating, rate] = useState(previous?.rating ?? 0);
  const [body, write] = useState(previous?.body ?? '');
  const [checking, check] = useState(false);
  const [discard, confirm] = useState(false);
  const [problem, warn] = useState('');
  const [changed, conflict] = useState<{ review?: PurchaseRating } | null>(null);
  const lock = useRef(false),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const dirty = (!!previous || !!body.trim() || !!rating) && changedRating(previous, rating, body);
  const end = previous ? editDeadline(previous) : null;
  const expired = !!previous && !canEditReview(previous);
  const done = async (value: PurchaseRating) => {
    if (!mounted.current) return;
    haptics.success();
    await Promise.all(
      [
        qk.myReviews(orderId),
        qk.reviews(item.product_id),
        qk.reviewable(item.product_id),
        qk.product(item.product_id),
        policyKey(buyer),
      ].map((queryKey) => qc.invalidateQueries({ queryKey })),
    );
    if (mounted.current) {
      onSaved?.(value.status);
      onClose();
    }
  };
  const submit = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async (input: ReviewWrite) => {
      const session = await apiForActor(buyer);
      return writeRating(
        {
          ...session,
          assertCurrent: async () => {
            if (!mounted.current) throw new Error('Abre de nuevo tu opinión.');
            await session.assertCurrent();
          },
        },
        input,
      );
    },
    onSuccess: done,
    onError: () => haptics.warning(),
    onSettled: () => {
      lock.current = false;
    },
  });
  const busy = checking || submit.isPending;
  const locked = busy || submit.isError || !!changed || expired;
  const ready = dirty && ratingAllowed(rating, body) && policy.ready && !locked && !discard;
  const save = () => {
    if (!ready || lock.current) return;
    lock.current = true;
    warn('');
    submit.mutate({ buyer, item, previous, rating, body, agreed: policy.agreed });
  };
  const recover = async () => {
    if (!submit.variables || lock.current || busy) return;
    check(true);
    warn('');
    try {
      const latest = await currentRating(await apiForActor(buyer), buyer, item);
      if (!mounted.current) return;
      if (latest && ratingPresent(latest, submit.variables)) {
        await done(latest);
        return;
      }
      if (!matchesReview(previous, latest)) conflict({ review: latest });
      else warn('No encontramos esos cambios. Revisa el texto antes de volver a guardar.');
      if (!policy.q.data?.accepted) await policy.q.refetch();
      submit.reset();
    } catch {
      warn('No pudimos comprobar tu opinión. Conservamos tu texto.');
    } finally {
      if (mounted.current) check(false);
    }
  };
  const close = () => {
    if (lock.current || busy) return;
    if (discard) {
      confirm(false);
      return;
    }
    if (dirty) confirm(true);
    else onClose();
  };
  return (
    <Sheet
      visible
      testID="review-sheet"
      title={discard ? '¿Descartar los cambios?' : previous ? 'Editar tu opinión' : '¿Qué tal tu compra?'}
      onClose={close}
      dismissible={!busy}
      footer={
        discard ? (
          <>
            <Button title="Seguir editando" full onPress={() => confirm(false)} />
            <Button title="Descartar" variant="ghost" full onPress={onClose} />
          </>
        ) : submit.error ? (
          <Button
            title="Revisar opinión"
            testID="review-recover"
            full
            loading={checking}
            onPress={() => void recover()}
          />
        ) : (
          <Button
            testID="review-submit"
            title={previous ? 'Guardar cambios' : 'Publicar opinión'}
            size="lg"
            full
            disabled={!ready}
            loading={submit.isPending}
            onPress={save}
          />
        )
      }
    >
      {discard ? (
        <Text color="textSecondary">Perderás las estrellas y el comentario que no has guardado.</Text>
      ) : (
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ProductImage path={item.image_path} style={{ width: 48 }} radius={10} />
            <View style={{ flex: 1 }}>
              <Text variant="label" numberOfLines={3}>
                {item.title}
              </Text>
              {variantDisplayTitle(item.variant_title) ? (
                <Text variant="caption" color="textSecondary">
                  {variantDisplayTitle(item.variant_title)}
                </Text>
              ) : null}
            </View>
          </View>
          {previous?.status === 'hidden' ? (
            <Banner body="Tu opinión está oculta por moderación. Editarla no la publica de nuevo automáticamente." />
          ) : null}
          {previous ? (
            <Text variant="caption" color="textSecondary">
              {expired || end === null
                ? 'Terminó el plazo de edición de 60 días.'
                : 'Puedes editarla hasta el ' + shortDateTime(new Date(end).toISOString()) + '.'}
            </Text>
          ) : null}
          <StarInput
            value={rating}
            disabled={locked}
            onChange={(v) => {
              warn('');
              rate(v);
            }}
          />
          <TextField
            testID="review-body"
            label="Tu comentario (opcional)"
            value={body}
            onChangeText={(v) => {
              warn('');
              write(v);
            }}
            maxLength={1000}
            multiline
            editable={!locked}
            placeholder="Calidad, tamaño, cómo llegó…"
            style={{ minHeight: 86, textAlignVertical: 'top' }}
            helper={
              body.length +
              '/1000 · Se publica con tu nombre y la inicial de tu apellido. Evita compartir datos personales.'
            }
          />
          <ParticipationRules rules={policy} action="compartir mi opinión" locked={locked} />
          {submit.error ? <Banner tone="warning" body={submit.error.message} /> : null}
          {changed ? (
            <Banner
              tone="warning"
              title="Tu opinión cambió"
              body={
                changed.review
                  ? 'Guardada · ' + changed.review.rating + '/5 · ' + (changed.review.body ?? 'Sin comentario')
                  : 'No hay una opinión guardada.'
              }
            >
              <Button
                title="Usar la versión guardada"
                variant="secondary"
                onPress={() => {
                  setPrevious(changed.review);
                  rate(changed.review?.rating ?? 0);
                  write(changed.review?.body ?? '');
                  conflict(null);
                }}
              />
            </Banner>
          ) : null}
          {problem ? <Banner tone="warning" body={problem} /> : null}
        </View>
      )}
    </Sheet>
  );
}
