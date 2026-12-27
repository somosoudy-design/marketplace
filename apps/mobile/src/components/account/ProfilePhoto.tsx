import type { Profile } from '@kora/api';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ScalePressable } from '@/components/ui/Pressable';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useAvatarUrl } from '@/lib/hooks';
import { qk } from '@/lib/query';
import { captureActorApi } from '@/lib/actor-api';
import { useTheme } from '@/theme';

/** Same limit and types as the avatars bucket (migration 20261010151906_avatars.sql), checked here first. */
const MAX_BYTES = 3 * 1024 * 1024;
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const TOO_BIG = 'La foto pesa más de 3 MB. Elige otra o recórtala más.';

export function initials(s: string) {
  const parts = s
    .replace(/@.*/, '')
    .split(/[\s._-]+/)
    .filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

/** The user's photo, or their initials when there is none. `uri` previews a photo that isn't saved yet. */
export function Avatar({
  path,
  uri,
  name,
  size = 56,
}: {
  path: string | null;
  uri?: string;
  name: string;
  size?: number;
}) {
  const t = useTheme();
  const signed = useAvatarUrl(uri ? null : path);
  const [broken, setBroken] = useState<string>();
  const source = uri ?? signed.data;
  const src = source && source !== broken ? source : undefined;
  const letters = initials(name);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: src ? t.colors.surfaceSunken : t.colors.brand,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {src ? (
        <Image
          testID="avatar-photo"
          accessibilityLabel=""
          accessible={false}
          cachePolicy="memory"
          onError={() => setBroken(source)}
          source={uri ? { uri } : { uri: src, cacheKey: path ?? undefined }}
          style={{ width: size, height: size }}
          contentFit="cover"
          transition={150}
        />
      ) : letters ? (
        <Text
          accessibilityRole="image"
          accessibilityLabel="Iniciales del perfil"
          variant={size >= 96 ? 'displayL' : 'title'}
          style={{ color: t.colors.onBrand }}
        >
          {letters}
        </Text>
      ) : (
        <View testID="avatar-placeholder">
          <Icon name="user" size={Math.round(size * 0.45)} color={t.colors.onBrand} />
        </View>
      )}
    </View>
  );
}

/**
 * The account's photo with a camera mark. Without a photo a tap opens the gallery; with one, a sheet to change it or
 * remove it. A picked photo is previewed and only saved on "Usar esta foto".
 */
export function ProfilePhoto({ userId, name, path }: { userId: string; name: string; path: string | null }) {
  const t = useTheme();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<{ uri: string; type: string } | null>(null);
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [confirmRemove, setConfirmRemove] = useState(false);
  const [review, setReview] = useState(false);
  const busyNow = useRef(false);
  const mounted = useRef(false);
  const prior = useRef(path);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const close = () => {
    if (busyNow.current) return;
    setOpen(false);
    setPicked(null);
    setConfirmRemove(false);
    setReview(false);
    setError(null);
  };

  const pick = async () => {
    if (busyNow.current) return;
    busyNow.current = true;
    setError(null);
    try {
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (!mounted.current || r.canceled || !r.assets[0]) return;
      const a = r.assets[0];
      const type = a.mimeType ?? 'image/jpeg';
      setOpen(true);
      if (!Object.hasOwn(TYPES, type)) return setError('Elige una foto en JPG, PNG o WebP.');
      if ((a.fileSize ?? 0) > MAX_BYTES) return setError(TOO_BIG);
      setPicked({ uri: a.uri, type });
    } catch {
      if (mounted.current) {
        setOpen(true);
        setError('No pudimos abrir la galería. Revisa el permiso para acceder a tus fotos.');
      }
    } finally {
      busyNow.current = false;
    }
  };

  const apply = async (action: 'save' | 'remove') => {
    if (busyNow.current || review || (action === 'save' && !picked)) return;
    busyNow.current = true;
    setBusy(action);
    setError(null);
    const expected = prior.current;
    try {
      const bound = await captureActorApi(userId);
      const before = await bound.api.account.profile(userId);
      await bound.assertCurrent();
      if (!mounted.current) return;
      if (before?.id !== userId || before.avatar_path !== expected) {
        if (before?.id === userId) qc.setQueryData([...qk.profile, userId], before);
        setReview(true);
        return setError('La foto cambió en otro lugar. Cierra esta ventana para revisar el perfil actual.');
      }
      let next: string | null = null;
      if (action === 'save' && picked) {
        const body = await (await fetch(picked.uri)).arrayBuffer();
        if (body.byteLength > MAX_BYTES) throw new Error(TOO_BIG);
        if (!body.byteLength) throw new Error('empty');
        await bound.assertCurrent();
        if (!mounted.current) return;
        next = await bound.api.account.uploadAvatar(userId, body, picked.type, TYPES[picked.type]);
      }
      if (!mounted.current) {
        if (next) await bound.api.account.discardAvatar(next);
        return;
      }
      await bound.assertCurrent();
      let saved: Profile | null;
      try {
        saved = await bound.api.account.setAvatar(userId, next, expected);
      } catch {
        // Never discard a possibly active image on a lost write response.
        await bound.assertCurrent();
        saved = await bound.api.account.profile(userId).catch(() => null);
      }
      await bound.assertCurrent();
      if (!mounted.current) return;
      if (!saved || saved.id !== userId || saved.avatar_path !== next) {
        if (saved?.id === userId) qc.setQueryData([...qk.profile, userId], saved);
        setReview(true);
        void qc.invalidateQueries({ queryKey: [...qk.profile, userId] });
        return setError('No pudimos confirmar el cambio. Cierra esta ventana y revisa tu foto.');
      }
      await qc.cancelQueries({ queryKey: [...qk.profile, userId] });
      await bound.assertCurrent();
      if (!mounted.current) return;
      qc.setQueryData([...qk.profile, userId], saved);
      if (expected) qc.removeQueries({ queryKey: qk.avatar(expected) });
      haptics.success();
      setOpen(false);
      setPicked(null);
      setConfirmRemove(false);
    } catch (e) {
      if (!mounted.current) return;
      setError(
        (e as Error).message === TOO_BIG
          ? TOO_BIG
          : 'No pudimos actualizar la foto. Revisa tu conexión e inténtalo de nuevo.',
      );
      haptics.warning();
    } finally {
      busyNow.current = false;
      if (mounted.current) setBusy(null);
    }
  };

  return (
    <>
      <ScalePressable
        testID="account-photo"
        accessibilityRole="button"
        accessibilityLabel={path ? 'Foto de perfil. Cambiarla o quitarla' : 'Agregar foto de perfil'}
        disabled={!!busy}
        onPress={() => {
          prior.current = path;
          if (path) setOpen(true);
          else void pick();
        }}
      >
        <Avatar path={path} name={name} />
        <View
          style={{
            position: 'absolute',
            right: -3,
            bottom: -3,
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: t.colors.surface,
            borderWidth: 1,
            borderColor: t.colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="camera" size={13} color={t.colors.textSecondary} />
        </View>
      </ScalePressable>

      <Sheet
        visible={open}
        dismissible={!busy}
        title={confirmRemove ? '¿Quitar tu foto?' : 'Foto de perfil'}
        onClose={close}
        testID="photo-sheet"
        footer={
          review ? (
            <Button title="Revisar perfil" full onPress={close} />
          ) : confirmRemove ? (
            <>
              <Button
                testID="photo-remove-cancel"
                title="Conservar foto"
                variant="secondary"
                full
                disabled={!!busy}
                onPress={() => setConfirmRemove(false)}
              />
              <Button
                testID="photo-remove-confirm"
                title="Sí, quitar foto"
                variant="danger"
                full
                loading={busy === 'remove'}
                onPress={() => apply('remove')}
              />
            </>
          ) : picked ? (
            <>
              <Button
                testID="photo-save"
                title="Usar esta foto"
                full
                loading={busy === 'save'}
                onPress={() => apply('save')}
              />
              <Button
                testID="photo-cancel"
                title="Cancelar"
                variant="secondary"
                full
                disabled={!!busy}
                onPress={close}
              />
            </>
          ) : (
            <>
              <Button
                testID="photo-pick"
                title={path ? 'Cambiar foto' : 'Elegir de la galería'}
                icon="image"
                full
                disabled={!!busy}
                onPress={pick}
              />
              {path ? (
                <Button
                  testID="photo-remove"
                  title="Quitar foto"
                  variant="ghost"
                  full
                  disabled={!!busy}
                  onPress={() => setConfirmRemove(true)}
                />
              ) : null}
            </>
          )
        }
      >
        <View style={{ alignItems: 'center', gap: 12, paddingVertical: 8 }}>
          <View>
            <Avatar path={path} uri={picked?.uri} name={name} size={144} />
            {busy ? (
              <View
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 72,
                  backgroundColor: 'rgba(0,0,0,0.35)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ActivityIndicator color="#FFFFFF" />
              </View>
            ) : null}
          </View>
          {confirmRemove && !review ? (
            <Text variant="bodySmall" align="center" color="textSecondary">
              En tu perfil se mostrarán tus iniciales o el icono de cuenta.
            </Text>
          ) : null}
          {picked && !busy && !review ? (
            <Text variant="caption" color="textMuted">
              Así se verá tu foto.
            </Text>
          ) : null}
          {error ? (
            <Text testID="photo-error" variant="caption" color="danger" align="center">
              {error}
            </Text>
          ) : null}
        </View>
      </Sheet>
    </>
  );
}
