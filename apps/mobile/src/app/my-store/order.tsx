import {
  variantDisplayTitle,
  buyerDeliveryLabel,
  deliverySteps,
  sameDelivery,
  sameDeliveryItems,
  missingGuide,
  transportStep,
} from '@kora/core';
import type { FulfillmentStep, SellerFulfillment } from '@kora/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { SellerChoice } from '@/components/seller/SellerChoice';
import { AdvancedPanel, SellerLoading, SellerScreen, SellerScroll } from '@/components/seller/SellerScreen';
import { UnsavedChanges } from '@/components/seller/UnsavedChanges';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Card } from '@/components/ui/Layout';
import { Banner, EmptyState, ErrorState } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/lib/auth';
import { haptics } from '@/lib/haptics';
import { useFulfillmentSteps } from '@/lib/hooks';
import { useSeller } from '@/lib/seller';
import { api, apiForActor } from '@/lib/supabase';

/** Presentation of server flags/payment level; advance_fulfillment authorizes the actual transition. */
function optionsFor(steps: FulfillmentStep[], f: SellerFulfillment) {
  return f.order_status === 'cancelled' ? [] : deliverySteps(steps, f, 'seller', f.payment_level).options;
}
export default function OrderScreen() {
  return (
    <SellerScreen>
      <LoadOrder />
    </SellerScreen>
  );
}
function LoadOrder() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { store } = useSeller();
  const { user } = useAuth();
  const ready = useQuery({
    queryKey: ['seller-orders-ready', user!.id],
    queryFn: api.seller.ordersReady,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const q = useQuery({
    queryKey: ['seller-delivery', user!.id, store!.id, id],
    queryFn: () => api.seller.fulfillment(store!.id, id!),
    enabled: !!id && ready.data === true,
  });
  const steps = useFulfillmentSteps();
  if (ready.isPending || (id && ready.data && q.isPending) || steps.isPending) return <SellerLoading />;
  if (ready.isError || q.isError || steps.isError)
    return (
      <ErrorState
        error={ready.error ?? q.error ?? steps.error}
        onRetry={() => {
          ready.refetch();
          q.refetch();
          steps.refetch();
        }}
      />
    );
  if (!ready.data)
    return (
      <SellerScroll>
        <Banner
          tone="info"
          body="Las acciones móviles aún no están habilitadas. Puedes consultar los pedidos o usar el panel."
        />
        <AdvancedPanel path="/vendedor/pedidos" />
      </SellerScroll>
    );
  if (!id || !q.data || q.data.id !== id || q.data.store_id !== store!.id)
    return (
      <EmptyState
        icon="receipt"
        title="No encontramos esta entrega"
        body="Puede pertenecer a otra tienda. Vuelve a Pedidos y actualiza la lista."
      />
    );
  return (
    <Delivery key={user!.id + store!.id + q.data.id} f={q.data} steps={steps.data ?? []} refresh={() => q.refetch()} />
  );
}
function Delivery({ f, steps, refresh }: { f: SellerFulfillment; steps: FulfillmentStep[]; refresh: () => unknown }) {
  const { user } = useAuth();
  const { store } = useSeller();
  const qc = useQueryClient();
  const key = ['seller-delivery', user!.id, store!.id, f.id];
  const [step, setStep] = useState('');
  const [note, setNote] = useState('');
  const [tracking, setTracking] = useState(f.tracking_number ?? '');
  const [carrier, setCarrier] = useState(f.carrier_name ?? '');
  const draft = JSON.stringify({ step, note, tracking, carrier });
  const [baseline, setBaseline] = useState(draft);
  const dirty = draft !== baseline;
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [confirm, setConfirm] = useState<(FulfillmentStep & { snapshot: SellerFulfillment }) | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const options = optionsFor(steps, f);
  const chosen = options.find((s) => s.code === step);
  const label = (code: string) =>
    buyerDeliveryLabel(code, steps.find((s) => s.flow === f.flow && s.code === code)?.label);
  const current = steps.find((s) => s.flow === f.flow && s.code === f.status);
  const next = current && steps.find((s) => s.flow === f.flow && s.seq > current.seq && s.code !== 'cancelled');
  const needsTracking = missingGuide(f, chosen?.code, tracking);
  const visibleTracking = transportStep(confirm?.code) ? tracking.trim() : '';
  const visibleCarrier = transportStep(confirm?.code) ? carrier.trim() : '';
  const scope = async () => {
    const session = await apiForActor(user!.id);
    const valid = async () => {
      await session.assertCurrent();
      if (!mounted.current || f.store_id !== store!.id) throw new Error('La tienda cambió. Abre la entrega de nuevo.');
    };
    const fresh = async () => {
      const value = await session.api.seller.fulfillment(store!.id, f.id);
      await valid();
      if (!value || value.store_id !== store!.id || value.id !== f.id)
        throw new Error('No encontramos esta entrega. Actualiza la lista.');
      qc.setQueryData(key, value);
      return value;
    };
    return { ...session, valid, fresh };
  };
  const same = (prev: SellerFulfillment, now: SellerFulfillment) =>
    sameDelivery(prev, now) &&
    sameDeliveryItems(prev.items, now.items) &&
    prev.payment_level === now.payment_level &&
    prev.order_status === now.order_status;
  const review = async () => {
    if (lock.current || !chosen) return;
    if (needsTracking) return setError('Agrega el número de guía para despachar.');
    lock.current = true;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const operation = await scope();
      const [now, actualSteps] = await Promise.all([operation.fresh(), operation.api.orders.steps()]);
      await operation.valid();
      const action = optionsFor(actualSteps, now).find((s) => s.code === chosen.code);
      if (!action || !same(f, now) || action.label !== chosen.label || action.buyer_label !== chosen.buyer_label)
        throw new Error('El estado o el pago cambió. Revisa los datos actualizados antes de continuar.');
      setConfirm({ ...action, snapshot: now });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const save = async () => {
    if (lock.current || !confirm) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const operation = await scope();
      const [now, actualSteps] = await Promise.all([operation.fresh(), operation.api.orders.steps()]);
      await operation.valid();
      if (now.status === confirm.code) {
        const event = [...now.fulfillment_events].sort((a, b) => b.id - a.id).find((e) => e.step_code === confirm.code);
        const matches =
          (event?.note ?? '') === note.trim() &&
          (!visibleTracking || now.tracking_number === visibleTracking) &&
          (!visibleCarrier || now.carrier_name === visibleCarrier);
        if (!matches)
          throw new Error(
            'Otra sesión completó este paso con datos distintos. Conservamos tu nota y guía. Revisa el historial antes de continuar.',
          );
      } else {
        if (
          !same(confirm.snapshot, now) ||
          missingGuide(now, confirm.code, visibleTracking) ||
          !optionsFor(actualSteps, now).some(
            (s) =>
              s.code === confirm.code &&
              s.label === confirm.label &&
              s.buyer_label === confirm.buyer_label &&
              s.requires_payment === confirm.requires_payment &&
              s.is_terminal === confirm.is_terminal,
          )
        )
          throw new Error('Esta acción ya no está permitida. Revisa el pago y el estado actual.');
        await operation.valid();
        await operation.api.seller.advance(f.id, confirm.code, {
          note: note.trim() || undefined,
          tracking: visibleTracking || undefined,
          carrier: visibleCarrier || undefined,
        });
      }
      const updated = await operation.fresh();
      const nextDraft = {
        step: '',
        note: '',
        tracking: updated.tracking_number ?? '',
        carrier: updated.carrier_name ?? '',
      };
      setStep('');
      setNote('');
      setTracking(nextDraft.tracking);
      setCarrier(nextDraft.carrier);
      setBaseline(JSON.stringify(nextDraft));
      setSuccess(`Estado confirmado: ${label(updated.status)}. Revisa el historial de la entrega.`);
      setConfirm(null);
      haptics.success();
      await Promise.all(
        ['seller-fulfillments', 'seller-dashboard', 'orders', 'order'].map((name) =>
          qc.invalidateQueries({ queryKey: [name] }),
        ),
      );
    } catch (e) {
      setError((e as Error).message || 'No pudimos actualizar. Intenta de nuevo.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const addr = f.ship_to && typeof f.ship_to === 'object' && !Array.isArray(f.ship_to) ? f.ship_to : {};
  return (
    <>
      <UnsavedChanges dirty={dirty} busy={busy} />
      <SellerScroll refresh={!dirty && !busy ? () => refresh() : undefined}>
        <Text variant="title">Pedido {f.order_number}</Text>
        <Text color="textSecondary">
          Entrega {f.seq} · {store!.name}
        </Text>
        <Badge label={label(f.status)} tone={f.status === 'delivered' ? 'success' : 'brand'} />
        {f.order_status !== 'cancelled' && f.status !== 'cancelled' && (
          <Badge
            label={
              f.payment_level === 'full'
                ? 'Pago confirmado'
                : f.payment_level === 'down_payment'
                  ? 'Anticipo confirmado'
                  : 'Esperando pago'
            }
            tone={f.payment_level === 'none' ? 'warning' : 'success'}
          />
        )}
        <Card style={{ gap: 12 }}>
          <Text variant="subtitle">Qué sigue</Text>
          <Text testID="seller-next-action" color="textSecondary">
            {current?.is_terminal ||
            f.status === 'cancelled' ||
            f.status === 'delivered' ||
            f.order_status === 'cancelled'
              ? 'Esta entrega está cerrada. Puedes consultar su historial.'
              : !current
                ? 'No hay cambios disponibles para este estado. Consulta la entrega en el panel.'
                : options.length
                  ? `Puedes actualizar a «${chosen?.label ?? options[0]!.label}» cuando completes esa tarea.`
                  : next && !next.seller_can_set
                    ? 'El siguiente paso lo gestiona la plataforma. No necesitas actualizarlo desde tu tienda.'
                    : 'Espera a que la plataforma confirme el pago requerido. No prepares ni despaches todavía.'}
          </Text>
        </Card>
        <Card style={{ gap: 12 }}>
          <Text variant="subtitle">Productos de esta entrega</Text>
          {f.items.map((item) => (
            <Text key={item.id}>
              {item.quantity} × {item.title}
              {variantDisplayTitle(item.variant_title) ? ` · ${variantDisplayTitle(item.variant_title)}` : ''}
              {item.refunded_qty
                ? ` · ${item.refunded_qty} ${f.status === 'cancelled' ? 'anulada' : 'reembolsada'}${item.refunded_qty === 1 ? '' : 's'}`
                : ''}
            </Text>
          ))}
        </Card>
        <Card style={{ gap: 10 }}>
          <Text variant="subtitle">Destino y transporte</Text>
          <Text>
            {addr.anonymized
              ? `Datos anonimizados · ${String(addr.city ?? '')}`
              : [
                  addr.recipient,
                  addr.phone,
                  ...(f.shipping_kind === 'store_pickup'
                    ? []
                    : [addr.line1, addr.municipality, addr.city, addr.region_name, addr.reference]),
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Sin dirección registrada'}
          </Text>
          <Text color="textSecondary">{f.shipping_method_name ?? 'Sin método de envío'}</Text>
          <Text color="textSecondary">
            {f.carrier_name ?? 'Sin transportista registrado'}
            {f.tracking_number ? ` · guía ${f.tracking_number}` : ''}
          </Text>
        </Card>
        {options.length ? (
          <Card style={{ gap: 16 }}>
            <Text variant="subtitle">Actualizar la entrega</Text>
            <SellerChoice
              label="Paso completado"
              testID="delivery-step"
              value={chosen?.code ?? ''}
              items={options.map((s) => ({ value: s.code, label: s.label }))}
              disabled={busy}
              onChange={(value) => {
                setStep(value);
                setError(null);
                setSuccess(null);
              }}
            />
            {transportStep(chosen?.code) ? (
              <>
                <TextField
                  testID="delivery-carrier"
                  label="Empresa de envío"
                  value={carrier}
                  editable={!busy}
                  onChangeText={setCarrier}
                />
                <TextField
                  testID="delivery-tracking"
                  label="Número de guía"
                  value={tracking}
                  editable={!busy}
                  onChangeText={setTracking}
                />
              </>
            ) : null}
            <TextField
              testID="delivery-note"
              label="Nota para el cliente (opcional)"
              value={note}
              multiline
              editable={!busy}
              onChangeText={setNote}
            />
            <Button
              testID="delivery-review"
              title="Revisar actualización"
              full
              loading={busy && !confirm}
              disabled={!!confirm || !chosen}
              onPress={review}
            />
          </Card>
        ) : null}
        {error && !confirm ? <Banner tone="danger" body={error} /> : null}
        {success ? <Banner tone="success" body={success} /> : null}
        <Card style={{ gap: 12 }}>
          <Text variant="subtitle">Historial de estados</Text>
          {f.fulfillment_events.length ? (
            [...f.fulfillment_events]
              .sort((a, b) => b.id - a.id)
              .map((e) => (
                <Text key={e.id} variant="bodySmall">
                  {new Date(e.created_at).toLocaleString('es-VE')} · {label(e.step_code)}
                  {e.note ? ` · ${e.note}` : ''}
                  {e.source === 'seller' ? ' · tienda' : e.source === 'admin' ? ' · administración' : ''}
                  {!e.visible_to_buyer ? ' · interno' : ''}
                </Text>
              ))
          ) : (
            <Text color="textSecondary">Sin cambios de estado registrados.</Text>
          )}
        </Card>
        <AdvancedPanel path="/vendedor/pedidos" />
      </SellerScroll>
      <ConfirmSheet
        testID="delivery-confirm"
        visible={!!confirm}
        title={`Actualizar a «${confirm?.label ?? ''}»`}
        body={`Confirma que completaste este paso para la entrega ${f.seq} del pedido ${f.order_number}. ${note.trim() ? `Nota · ${note.trim()}. ` : ''}${visibleCarrier ? `Transporte · ${visibleCarrier}. ` : ''}${visibleTracking ? `Guía · ${visibleTracking}. ` : ''}${confirm?.is_terminal ? 'Esta acción cierra la entrega. Confirma que ya la recibió el cliente.' : `El cliente verá «${confirm?.buyer_label || confirm?.label || ''}».`}`}
        confirm="Confirmar actualización"
        danger={false}
        loading={busy}
        error={error}
        onClose={() => {
          if (!busy) {
            setConfirm(null);
            setError(null);
          }
        }}
        onConfirm={save}
      />
    </>
  );
}
