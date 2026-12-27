import { addressSchema, addressDraft, deliveryPhone, cityOptions, changeRegion } from '@kora/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Address } from '@kora/api';
import * as Crypto from 'expo-crypto';
import { usePreventRemove } from 'expo-router/react-navigation';
import { router, useNavigation, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OptionsSheet } from '@/components/catalog/Catalog';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { ScalePressable } from '@/components/ui/Pressable';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Banner, ErrorState, EmptyState, OfflineState, waitingForNetwork } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/lib/auth';
import { haptics } from '@/lib/haptics';
import { useAddresses } from '@/lib/hooks';
import { qk } from '@/lib/query';
import { api, apiForActor } from '@/lib/supabase';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme';

type Form = ReturnType<typeof addressDraft>;
const LABELS = ['Casa', 'Oficina'];

export default function EditAddressScreen() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const { user } = useAuth();
  const addresses = useAddresses();
  if (!user)
    return (
      <EmptyState
        title="Inicia sesión para guardar direcciones"
        action="Ingresar"
        onAction={() => router.replace('/sign-in')}
      />
    );
  if (waitingForNetwork(addresses)) return <OfflineState />;
  if (addresses.isPending)
    return (
      <View style={{ padding: 16 }}>
        <Skeleton height={200} />
      </View>
    );
  if (addresses.isError && !addresses.data)
    return <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />;
  const row = addresses.data?.find((a) => a.id === id);
  if (id !== undefined && (!row || row.user_id !== user.id))
    return (
      <EmptyState
        icon="map-pin"
        title="Dirección no disponible"
        body="Vuelve a tus direcciones para consultar los datos actuales."
        action="Mis direcciones"
        onAction={() => router.replace('/addresses')}
      />
    );
  return (
    <AddressForm
      key={user.id + '-' + (id ?? 'new')}
      buyerId={user.id}
      initial={row}
      fromCheckout={from === 'checkout'}
      first={!addresses.data?.some((a) => a.id !== id)}
      count={addresses.data?.length ?? 0}
    />
  );
}
function AddressForm({
  buyerId,
  initial,
  fromCheckout,
  first,
  count,
}: {
  buyerId: string;
  initial?: Address;
  fromCheckout: boolean;
  first: boolean;
  count: number;
}) {
  const t = useTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [saved] = useState(initial);
  const id = saved?.id;
  const [original] = useState(() => addressDraft(saved, first));
  const [f, setF] = useState<Form>(original);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [regionSheet, setRegionSheet] = useState(false);
  const [more, setMore] = useState(!!(original.municipality || original.reference || original.id_document));
  const [customLabel, setCustomLabel] = useState(!LABELS.includes(original.label));
  const [focusCustom, requestNameFocus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [discard, setDiscard] = useState<{ leave: () => void } | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const active = useRef(true);
  const pending = useRef(false);
  const leaving = useRef(false);
  const draftKey = useRef<string | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const regions = useQuery({ queryKey: ['regions'], queryFn: () => api.account.regions(), staleTime: Infinity });
  const cities = useQuery({
    queryKey: ['cities', f.region_code],
    queryFn: () => api.account.cities(f.region_code),
    enabled: !!f.region_code,
    staleTime: Infinity,
    retry: false,
  });
  const key = [...qk.addresses, buyerId];
  const back = () => {
    leaving.current = true;
    if (router.canGoBack()) router.back();
    else router.replace(fromCheckout ? '/checkout' : '/addresses');
  };
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: ['checkout', buyerId] });
  };
  const fail = () => {
    pending.current = false;
    if (!active.current) return;
    haptics.warning();
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const save = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async () => {
      const value = addressSchema.safeParse({ ...f, phone: deliveryPhone(f.phone), is_default: first || f.is_default });
      if (!value.success) {
        const errs = Object.fromEntries(value.error.issues.map((i) => [String(i.path[0]), i.message]));
        setErrors(errs);
        if (errs.id_document || errs.municipality || errs.reference) setMore(true);
        throw new Error('Revisa los campos marcados.');
      }
      setErrors({});
      const bound = await apiForActor(buyerId);
      draftKey.current ??= id ?? Crypto.randomUUID();
      await bound.assertCurrent();
      const row = await bound.api.account.saveBuyerAddress(buyerId, draftKey.current, value.data, saved);
      await bound.assertCurrent();
      return row;
    },
    onSuccess: async (row) => {
      if (!active.current) return;
      await qc.cancelQueries({ queryKey: key });
      if (!active.current) return;
      qc.setQueryData<Address[]>(key, (old) => {
        const others = (old ?? []).filter((a) => a.id !== row.id);
        return row.is_default
          ? [row, ...others.map((a) => (a.is_default ? { ...a, is_default: false } : a))]
          : [...others, row];
      });
      if (fromCheckout) qc.setQueryData(['checkout-return-address', buyerId], row.id);
      haptics.success();
      back();
      refresh();
    },
    onError: fail,
  });
  const remove = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async () => {
      if (!saved) throw new Error('Dirección no disponible.');
      const bound = await apiForActor(buyerId);
      await bound.assertCurrent();
      await bound.api.account.removeBuyerAddress(buyerId, saved);
      await bound.assertCurrent();
    },
    onSuccess: () => {
      if (!active.current) return;
      haptics.success();
      setConfirmDelete(false);
      back();
      refresh();
    },
    onError: () => {
      fail();
      refresh();
    },
  });
  const busy = remove.isPending || save.isPending;
  const modified = JSON.stringify(f) !== JSON.stringify(original);
  usePreventRemove(busy || modified, ({ data }) => {
    if (leaving.current) {
      navigation.dispatch(data.action);
      return;
    }
    if (pending.current) return;
    setDiscard({
      leave: () => {
        leaving.current = true;
        navigation.dispatch(data.action);
      },
    });
  });
  const submit = (kind: 'save' | 'remove') => {
    if (busy || pending.current || leaving.current) return;
    pending.current = true;
    if (kind === 'save') save.mutate();
    else remove.mutate();
  };
  const set = (k: keyof Form) => (v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }));
  };
  const region = regions.data?.find((r) => r.code === f.region_code);
  const suggestions = cityOptions(cities.data ?? [], f.city, 5);
  const canSave = regions.isSuccess && regions.data.length > 0 && regions.fetchStatus !== 'paused';
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: t.colors.background }}
    >
      <ScrollView
        pointerEvents={busy ? 'none' : 'auto'}
        ref={scrollRef}
        contentContainerStyle={{
          padding: 20,
          gap: 28,
          paddingBottom: 32,
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
        }}
        keyboardShouldPersistTaps="handled"
      >
        {regions.isError || (regions.isSuccess && !regions.data?.length) || regions.fetchStatus === 'paused' ? (
          <Banner tone="warning" body="No pudimos cargar los estados. Tus datos siguen en el formulario.">
            <Button title="Volver a intentar" variant="secondary" onPress={() => regions.refetch()} />
          </Banner>
        ) : null}
        {save.error ? <Banner tone="danger" icon="circle-alert" body={(save.error as Error).message} /> : null}

        <Section title="Quién recibe">
          <TextField
            editable={!busy}
            testID="addr-recipient"
            maxLength={120}
            label="Nombre y apellido"
            value={f.recipient}
            onChangeText={set('recipient')}
            error={errors.recipient}
            autoComplete="name"
            textContentType="name"
          />
          <TextField
            editable={!busy}
            testID="addr-phone"
            label="Teléfono"
            value={f.phone}
            onChangeText={set('phone')}
            error={errors.phone}
            keyboardType="phone-pad"
            placeholder="0412 123 4567"
            autoComplete="tel"
            textContentType="telephoneNumber"
            helper="La empresa de envío lo usa para coordinar la entrega."
          />
        </Section>

        <Section title="Dónde">
          <View style={{ gap: 6 }}>
            <Text variant="label" color="textSecondary">
              Estado
            </Text>
            <ScalePressable
              testID="addr-region"
              disabled={!canSave || busy}
              scaleTo={0.99}
              accessibilityRole="button"
              accessibilityLabel={region ? `Estado: ${region.name}. Cambiar` : 'Elige el estado'}
              onPress={() => setRegionSheet(true)}
              style={{
                minHeight: 50,
                borderRadius: t.radii.md,
                borderWidth: errors.region_code ? 1.5 : 1,
                borderColor: errors.region_code ? t.colors.danger : t.colors.border,
                backgroundColor: t.colors.surface,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 14,
              }}
            >
              <Text style={{ flex: 1 }} color={region ? 'text' : 'textMuted'}>
                {region?.name ?? 'Elige el estado'}
              </Text>
              <Icon name="chevron-down" size={18} color={t.colors.textMuted} />
            </ScalePressable>
            {errors.region_code ? (
              <Text variant="caption" color="danger">
                {errors.region_code}
              </Text>
            ) : null}
          </View>
          <View style={{ gap: 8 }}>
            <TextField
              editable={!busy}
              testID="addr-city"
              maxLength={80}
              label="Ciudad"
              value={f.city}
              onChangeText={set('city')}
              error={errors.city}
              textContentType="addressCity"
              placeholder={region ? undefined : 'Elige primero el estado'}
            />
            {suggestions.length ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: 8 }}
                testID="addr-city-suggestions"
              >
                {suggestions.map((c) => (
                  <Chip
                    key={c.id}
                    testID={`addr-city-${c.name}`}
                    label={c.name}
                    onPress={() => {
                      haptics.select();
                      set('city')(c.name);
                    }}
                  />
                ))}
              </ScrollView>
            ) : null}
          </View>
          <TextField
            editable={!busy}
            testID="addr-line1"
            maxLength={200}
            label="Dirección"
            value={f.line1}
            onChangeText={set('line1')}
            error={errors.line1}
            placeholder="Calle, casa o edificio y n.º"
            multiline
            autoComplete="street-address"
            textContentType="fullStreetAddress"
          />

          {more ? (
            <View style={{ gap: 16 }}>
              <TextField
                editable={!busy}
                testID="addr-reference"
                maxLength={200}
                label="Punto de referencia"
                value={f.reference}
                onChangeText={set('reference')}
                placeholder="Frente a la plaza"
                error={errors.reference}
              />
              <TextField
                editable={!busy}
                testID="addr-municipality"
                maxLength={80}
                label="Municipio"
                error={errors.municipality}
                value={f.municipality}
                onChangeText={set('municipality')}
              />
              <TextField
                editable={!busy}
                testID="addr-id"
                label="Cédula o RIF de quien recibe"
                value={f.id_document}
                onChangeText={set('id_document')}
                error={errors.id_document}
                autoCapitalize="characters"
                placeholder="V-12345678"
                helper="Algunas empresas de envío la piden al retirar en oficina."
              />
            </View>
          ) : (
            <ScalePressable
              testID="addr-more"
              accessibilityRole="button"
              onPress={() => setMore(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                alignSelf: 'flex-start',
                paddingVertical: 4,
              }}
            >
              <Icon name="plus" size={16} color={t.colors.brand} />
              <Text variant="label" color="brand">
                Agregar referencia, municipio o cédula
              </Text>
            </ScalePressable>
          )}
        </Section>

        <Section title="Guárdala como">
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {LABELS.map((l) => (
              <Chip
                key={l}
                testID={`addr-label-${l}`}
                label={l}
                icon={l === 'Casa' ? 'house' : 'store'}
                selected={!customLabel && f.label === l}
                onPress={() => {
                  setCustomLabel(false);
                  set('label')(l);
                }}
              />
            ))}
            <Chip
              testID="addr-label-other"
              label="Otro"
              selected={customLabel}
              onPress={() => {
                requestNameFocus(true);
                setCustomLabel(true);
                set('label')(LABELS.includes(f.label) ? '' : f.label);
              }}
            />
          </View>
          {customLabel ? (
            <TextField
              editable={!busy}
              testID="addr-label"
              maxLength={40}
              label="Nombre"
              value={f.label}
              onChangeText={set('label')}
              error={errors.label}
              placeholder="Casa de mi mamá, Consultorio…"
              autoFocus={focusCustom}
            />
          ) : null}
          {errors.label && !customLabel ? (
            <Text variant="caption" color="danger">
              {errors.label}
            </Text>
          ) : null}
          {!first && !saved?.is_default ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text>Usar como dirección principal</Text>
                <Text variant="caption" color="textMuted">
                  La elegimos primero al comprar.
                </Text>
              </View>
              <Switch
                testID="addr-default"
                accessibilityLabel="Usar como dirección principal"
                value={f.is_default}
                onValueChange={(v) => setF((x) => ({ ...x, is_default: v }))}
                trackColor={{ true: t.colors.brand, false: t.colors.borderStrong }}
              />
            </View>
          ) : null}
        </Section>

        {id && saved && !fromCheckout ? (
          <Button
            testID="addr-delete"
            title="Eliminar esta dirección"
            icon="trash"
            variant="danger"
            disabled={busy}
            onPress={() => {
              remove.reset();
              setConfirmDelete(true);
            }}
          />
        ) : null}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: insets.bottom + 12,
          backgroundColor: t.colors.chrome,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: t.colors.borderStrong,
        }}
      >
        <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          <Button
            testID="addr-save"
            title={id ? 'Guardar cambios' : 'Guardar dirección'}
            size="lg"
            full
            disabled={!canSave || busy}
            loading={save.isPending}
            onPress={() => submit('save')}
          />
        </View>
      </View>

      <ConfirmSheet
        visible={confirmDelete}
        testID="addr-delete"
        title={`¿Eliminar «${saved?.label ?? 'esta dirección'}»?`}
        body={`Tus pedidos anteriores conservan la dirección de compra.${saved?.is_default && count > 1 ? ' La dirección que agregaste más recientemente pasa a ser la principal.' : ''}`}
        confirm={remove.isError ? 'Volver a la lista' : 'Eliminar'}
        cancel="Conservarla"
        loading={remove.isPending}
        error={remove.error ? (remove.error as Error).message : null}
        onConfirm={() => {
          if (remove.isError) {
            setConfirmDelete(false);
            back();
            return;
          }
          submit('remove');
        }}
        onClose={() => setConfirmDelete(false)}
      />

      <ConfirmSheet
        visible={!!discard}
        title="¿Descartar los cambios?"
        testID="addr-discard"
        body="Los datos sin guardar se perderán."
        confirm="Descartar"
        cancel="Seguir editando"
        onClose={() => setDiscard(null)}
        onConfirm={() => discard?.leave()}
      />
      <OptionsSheet
        visible={regionSheet}
        title="Estado"
        options={(regions.data ?? []).map((r) => ({ key: r.code, label: r.name, selected: r.code === f.region_code }))}
        onSelect={(k) => {
          // a city typed for another state is almost certainly wrong now
          setF((x) => changeRegion(x, k));
          setErrors((e) => ({ ...e, region_code: '' }));
          setRegionSheet(false);
        }}
        onClose={() => setRegionSheet(false)}
      />
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 14 }}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
