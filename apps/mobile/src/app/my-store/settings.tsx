import { type Store } from '@kora/api';
import { STORE_STATUS_LABEL, publicStoreSlug } from '@kora/core';
import { profileFields, type Picture, type ProfileFields, type ProfileChoice } from '@kora/core/store-profile';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, router } from 'expo-router';
import { useRef, useState, useEffect } from 'react';
import { View, type ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AdvancedPanel, SellerScreen, SellerScroll } from '@/components/seller/SellerScreen';
import { pickSellerImage } from '@/components/seller/SellerImage';
import { Identity, Palette, ConflictOptions, type Pictures } from '@/components/seller/StoreIdentity';
import { UnsavedChanges } from '@/components/seller/UnsavedChanges';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Layout';
import { Banner } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { haptics } from '@/lib/haptics';
import { useAuth } from '@/lib/auth';
import { brand } from '@/lib/brand';
import { SellerProvider, useSeller } from '@/lib/seller';
import { combineDraft, saveStore } from '@/lib/store-editor';
import { useTheme } from '@/theme';

export default function SellerSettingsScreen() {
  const { storeId } = useLocalSearchParams<{ storeId?: string | string[] }>();
  const editor = (
    <SellerScreen>
      <Settings />
    </SellerScreen>
  );
  return storeId === undefined ? editor : <SellerProvider requestedId={storeId}>{editor}</SellerProvider>;
}
function Settings() {
  const { store } = useSeller();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const actor = user!.id;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const scroll = useRef<ScrollView>(null);
  const top = () => requestAnimationFrame(() => scroll.current?.scrollTo({ y: 0, animated: false }));
  const [base, setBase] = useState(store!);
  const [f, setF] = useState(() => profileFields(store!));
  const [images, setImages] = useState<Pictures>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [remote, setRemote] = useState<Store>();
  const [choices, choose] = useState<ProfileChoice>({});
  const [merged, setMerged] = useState('');
  const dirty = !combineDraft(base, f, images, base).unchanged;
  const conflict = remote ? combineDraft(base, f, images, remote, choices) : undefined;
  const nameError =
    f.name.trim().length < 2 || f.name.trim().length > 60 ? 'Escribe un nombre de 2 a 60 caracteres.' : null;
  const emailError =
    f.contact_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contact_email.trim())
      ? 'Revisa el correo, por ejemplo tienda@ejemplo.com.'
      : null;
  const resetStatus = () => {
    setSaved(false);
    setError('');
    setMerged('');
  };
  const change = <K extends keyof ProfileFields>(key: K, value: ProfileFields[K]) => {
    setF((old) => ({ ...old, [key]: value }));
    resetStatus();
  };
  const undo = (key: Picture) => {
    setImages((old) => ({ ...old, [key]: undefined }));
    resetStatus();
  };
  const pick = async (key: Picture) => {
    if (lock.current) return;
    lock.current = true;
    try {
      const image = await pickSellerImage(key === 'logo' ? [1, 1] : [16, 9]);
      if (image && mounted.current) {
        setImages((old) => ({ ...old, [key]: image }));
        resetStatus();
      }
    } catch (err) {
      resetStatus();
      setError((err as Error).message || 'No pudimos abrir la imagen. Elige otra.');
      top();
    } finally {
      lock.current = false;
    }
  };
  // A refresh may complete after this screen opens. Update an untouched form only.
  if (!dirty && !busy && !remote && Date.parse(store!.updated_at) > Date.parse(base.updated_at)) {
    setBase(store!);
    setF(profileFields(store!));
    setSaved(false);
  }
  const apply = (row: Store, reset = false) => {
    const state = combineDraft(base, f, images, row, choices);
    setBase(row);
    setF(reset ? profileFields(row) : state.next);
    setImages(reset ? {} : state.images);
    setRemote(undefined);
    choose({});
    resetStatus();
    setConfirm(false);
    if (!reset)
      setMerged(
        state.unchanged
          ? 'Ya tienes la versión guardada.'
          : 'Revisa el resultado y guarda los cambios para publicarlos.',
      );
    top();
  };
  const save = async () => {
    if (lock.current || nameError || emailError || !dirty || remote) return;
    lock.current = true;
    setBusy(true);
    resetStatus();
    try {
      await qc.cancelQueries({ queryKey: ['seller-access', actor] });
      const result = await saveStore(actor, base, f, images, () => mounted.current);
      if (!mounted.current) return;
      const { row } = result;
      if (result.type === 'conflict') {
        setRemote(row);
        choose({});
        top();
        return;
      }
      if (result.type === 'changed') {
        apply(row);
        return;
      }
      qc.setQueryData<ReturnType<typeof useSeller>['access']['data']>(['seller-access', actor], (existing) =>
        existing ? { ...existing, stores: existing.stores.map((prev) => (prev.id === row.id ? row : prev)) } : existing,
      );
      apply(row, true);
      setSaved(true);
      haptics.success();
      for (const key of ['store', 'home', 'search', 'product', 'seller-access'])
        void qc.invalidateQueries({ queryKey: key === 'seller-access' ? [key, actor] : [key] });
    } catch (e) {
      if (mounted.current) {
        setError((e as Error).message || 'No pudimos confirmar el cambio. Revisa tu conexión.');
        top();
      }
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const disabled = busy || !!remote;
  const fieldsInvalid = !!(nameError || emailError);
  return (
    <>
      <UnsavedChanges dirty={dirty} busy={busy} />
      <SellerScroll scrollRef={scroll}>
        {error ? <Banner tone="danger" title="Tu borrador sigue aquí" body={error} /> : null}
        {saved ? (
          <Banner tone="success" icon="check" body="Perfil guardado. Los datos de tu tienda quedaron actualizados." />
        ) : null}
        {merged ? <Banner tone="info" title="Perfil actualizado" body={merged} /> : null}
        {remote && conflict ? (
          <ConflictOptions
            row={remote}
            local={f}
            images={images}
            conflicts={conflict.conflicts}
            choices={choices}
            choose={(key, kind) => choose((old) => ({ ...old, [key]: kind }))}
          />
        ) : null}
        <View style={{ gap: 10 }}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Text variant="label" color="textSecondary">
              Vista previa
            </Text>
            <Badge
              label={STORE_STATUS_LABEL[store!.status] ?? 'Tienda'}
              tone={store!.status === 'active' ? 'success' : 'warning'}
            />
          </View>
          <Identity base={base} fields={f} disabled={disabled} images={images} pick={pick} undo={undo} />
          {store!.status === 'active' && !dirty && !busy ? (
            <Button
              title="Ver tienda pública"
              testID="store-open-public"
              variant="ghost"
              icon="store"
              onPress={() => router.push({ pathname: '/tienda/[slug]', params: { slug: publicStoreSlug(store!) } })}
            />
          ) : null}
        </View>
        <Card style={{ gap: 15 }}>
          <Text variant="title" accessibilityRole="header">
            Identidad y contacto
          </Text>
          <TextField
            testID="store-name"
            label="Nombre comercial"
            value={f.name}
            maxLength={60}
            error={nameError}
            editable={!disabled}
            onChangeText={(v) => change('name', v)}
          />
          <TextField
            testID="store-tagline"
            label="Frase corta"
            value={f.tagline}
            maxLength={90}
            editable={!disabled}
            onChangeText={(v) => change('tagline', v)}
          />
          <TextField
            testID="store-description"
            label="Descripción"
            value={f.description}
            multiline
            style={{ minHeight: 88, textAlignVertical: 'top' }}
            maxLength={2000}
            editable={!disabled}
            onChangeText={(v) => change('description', v)}
          />
          <TextField
            testID="store-email"
            label="Correo de contacto"
            value={f.contact_email}
            keyboardType="email-address"
            autoCorrect={false}
            autoCapitalize="none"
            helper="Usa un correo comercial que puedas compartir con clientes."
            error={emailError}
            editable={!disabled}
            onChangeText={(v) => change('contact_email', v)}
          />
          <Palette value={f.accent} select={(v) => change('accent', v)} disabled={disabled} />
        </Card>
        <Card style={{ gap: 16 }}>
          <Text variant="title" accessibilityRole="header">
            Envíos y políticas
          </Text>
          <TextField
            testID="store-shipping"
            label="Información de envíos"
            value={f.shipping_info}
            multiline
            editable={!disabled}
            onChangeText={(v) => change('shipping_info', v)}
          />
          <TextField
            testID="store-returns"
            label="Cambios y devoluciones"
            value={f.returns}
            multiline
            editable={!disabled}
            onChangeText={(v) => change('returns', v)}
          />
          <TextField
            testID="store-warranty"
            label="Garantía"
            value={f.warranty}
            multiline
            editable={!disabled}
            onChangeText={(v) => change('warranty', v)}
          />
        </Card>
        <Text variant="bodySmall" color="textSecondary">
          {brand.name} administra el enlace y la aprobación de la tienda.
        </Text>
        <AdvancedPanel path={'/vendedor/tienda?id=' + encodeURIComponent(base.id)} />
      </SellerScroll>

      {dirty || busy ? (
        <View
          style={{
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: 16,
            paddingTop: 10,
            paddingBottom: Math.max(10, insets.bottom),
          }}
        >
          <View style={{ gap: 6, maxWidth: 688, width: '100%', alignSelf: 'center' }}>
            <Text
              variant="bodySmall"
              align="center"
              color={fieldsInvalid ? 'danger' : 'textSecondary'}
              accessibilityLiveRegion="polite"
              testID="store-dirty"
            >
              {busy
                ? 'Guardando tu perfil…'
                : remote
                  ? conflict?.ready
                    ? 'Comprueba tus elecciones'
                    : 'Elige una opción por campo'
                  : fieldsInvalid
                    ? nameError
                      ? 'Revisa el nombre comercial'
                      : 'Revisa el correo de contacto'
                    : 'Cambios sin guardar'}
            </Text>
            <View style={{ gap: 8, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                title="Descartar"
                testID="store-discard"
                variant="ghost"
                disabled={busy}
                onPress={() => setConfirm(true)}
              />
              {remote ? (
                <Button
                  title="Combinar"
                  testID="store-merge"
                  style={{ flexGrow: 1 }}
                  disabled={!conflict?.ready}
                  onPress={() => apply(remote)}
                />
              ) : (
                <Button
                  title={error ? 'Reintentar' : 'Guardar'}
                  accessibilityLabel={error ? 'Reintentar guardado' : 'Guardar cambios'}
                  testID="store-save"
                  style={{ flexGrow: 1 }}
                  loading={busy}
                  disabled={!dirty || fieldsInvalid}
                  onPress={save}
                />
              )}
            </View>
          </View>
        </View>
      ) : null}
      <ConfirmSheet
        visible={confirm}
        title="¿Descartar los cambios?"
        body="Se perderán los cambios de este borrador. Tu tienda seguirá como estaba guardada."
        confirm="Descartar"
        cancel="Seguir editando"
        testID="store-discard-changes"
        onClose={() => setConfirm(false)}
        onConfirm={() => apply(remote ?? store!, true)}
      />
    </>
  );
}
