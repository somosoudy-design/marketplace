import { isCurrentProfile, pushPreference, saveBuyerPreference, PreferenceError, type PreferenceName } from '@kora/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, Switch, View } from 'react-native';
import { LegalLinks } from '@/components/account/LegalLinks';
import { useReviewMenu } from '@/components/community/ReviewMenu';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Chip } from '@/components/ui/Chip';
import { Card, Divider } from '@/components/ui/Layout';
import { Banner } from '@/components/ui/States';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/lib/auth';
import { authTarget } from '@/lib/auth-navigation';
import { captureActorApi } from '@/lib/actor-api';
import { useProfile } from '@/lib/hooks';
import { pushAllowed, registerForPush } from '@/lib/push';
import { qk, useOnline } from '@/lib/query';
import { useTheme, type SchemePreference } from '@/theme';

const schemes: { v: SchemePreference; l: string }[] = [
  { v: 'system', l: 'Automático' },
  { v: 'light', l: 'Claro' },
  { v: 'dark', l: 'Oscuro' },
];

export default function SettingsScreen() {
  const t = useTheme();
  const { user, ready } = useAuth();
  return (
    <ScrollView
      style={{ backgroundColor: t.colors.background }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{
        padding: 16,
        gap: 16,
        paddingBottom: 48,
        width: '100%',
        maxWidth: 720,
        alignSelf: 'center',
      }}
    >
      <Card style={{ gap: 12 }}>
        <Text variant="title">Apariencia</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {schemes.map((s) => (
            <Chip key={s.v} label={s.l} selected={t.preference === s.v} onPress={() => t.setPreference(s.v)} />
          ))}
        </View>
      </Card>
      {user && ready ? (
        <AccountSettings key={user.id} id={user.id} />
      ) : (
        <>
          <Card style={{ gap: 12 }}>
            <Text variant="title">Preferencias de tu cuenta</Text>
            <Text color="textSecondary">Entra para elegir los avisos y administrar tu historial.</Text>
            <Button
              title="Iniciar sesión"
              disabled={!ready}
              full
              onPress={() => router.push(authTarget('/sign-in', '/settings'))}
            />
          </Card>
          <LegalLinks />
        </>
      )}
    </ScrollView>
  );
}

type Action = PreferenceName | 'history' | 'deletion' | 'device';
type Feedback = { field: Action; body: string; error?: boolean; refresh?: boolean };

function AccountSettings({ id }: { id: string }) {
  const openReviews = useReviewMenu();
  const qc = useQueryClient();
  const profile = useProfile(true);
  const online = useOnline();
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState<'history' | 'deletion'>();
  const [busy, setBusy] = useState<Action>();
  const [message, setMessage] = useState<Feedback>();
  const [device, setDevice] = useState<string>();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const pending = useRef(false);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      let active = true;
      pushAllowed()
        .then((result) => {
          if (active) setAllowed(result);
        })
        .catch(() => {
          if (active) setAllowed(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );
  const deletionKey = ['pending-deletion', id];
  const deletion = useQuery({
    queryKey: deletionKey,
    retry: false,
    staleTime: 0,
    queryFn: async () => {
      const bound = await captureActorApi(id);
      const open = await bound.api.account.pendingDeletion(id);
      await bound.assertCurrent();
      return open;
    },
  });
  const p = profile.data;
  const valid = isCurrentProfile(p, id) && !profile.isError;
  const locked = !!busy || !online || !valid || profile.isFetching || !!message?.refresh;
  const retry = async () => {
    if (pending.current || !online) return;
    const response = await profile.refetch();
    if (alive.current && response.isSuccess && isCurrentProfile(response.data, id)) setMessage(undefined);
  };
  const change = async (field: Action, value = false) => {
    if (
      pending.current ||
      locked ||
      !p ||
      (field === 'deletion' && (deletion.isFetching || deletion.isError || deletion.data))
    )
      return;
    pending.current = true;
    setBusy(field);
    setMessage(undefined);
    try {
      const bound = await captureActorApi(id);
      if (!alive.current) return;
      if (field === 'history') {
        await bound.api.account.clearActivity();
        await bound.assertCurrent();
        if (!alive.current) return;
        setMessage({ field, body: 'Historial borrado.' });
      } else if (field === 'deletion') {
        let open = await bound.api.account.pendingDeletion(id);
        await bound.assertCurrent();
        if (!alive.current) return;
        if (!open) {
          try {
            const receipt = await bound.api.account.requestDeletion(reason.trim() || undefined);
            if (!receipt) throw new Error('missing');
            open = { status: 'requested' };
          } catch {
            await bound.assertCurrent();
            open = await bound.api.account.pendingDeletion(id);
            if (!open) throw new Error('unconfirmed');
          }
        }
        await bound.assertCurrent();
        if (!alive.current) return;
        qc.setQueryData(deletionKey, open);
        setReason('');
      } else if (field === 'device') {
        const result = await registerForPush(id);
        await bound.assertCurrent();
        if (!alive.current) return;
        setDevice(result);
        const permission = await pushAllowed().catch(() => false);
        if (alive.current) setAllowed(permission);
      } else {
        const saved = await saveBuyerPreference(bound, id, p, field, value);
        if (!alive.current) return;
        await qc.cancelQueries({ queryKey: [...qk.profile, id] });
        await bound.assertCurrent();
        if (!alive.current) return;
        qc.setQueryData([...qk.profile, id], saved);
        if (field === 'push') setDevice(undefined);
        setMessage({ field, body: 'Preferencia guardada.' });
      }
      if (field === 'personalized' || field === 'history') {
        // Forget stale suggestions even when a fresh response is temporarily unavailable.
        await qc.resetQueries({ queryKey: [...qk.home, id] });
      }
    } catch (cause) {
      if (!alive.current) return;
      const body =
        field === 'history'
          ? 'No pudimos confirmar si se borró el historial. No repetimos la solicitud.'
          : field === 'deletion'
            ? 'No pudimos confirmar la solicitud. Revisa su estado antes de volver a intentarlo.'
            : field === 'device'
              ? 'No pudimos activar este teléfono. Revisa la conexión y los permisos.'
              : cause instanceof PreferenceError
                ? cause.message
                : 'No pudimos comprobar el cambio. Actualiza tus preferencias.';
      setMessage({ field, body, error: true, refresh: !['history', 'deletion', 'device'].includes(field) });
      if (field === 'deletion') void deletion.refetch();
    } finally {
      pending.current = false;
      if (alive.current) {
        setBusy(undefined);
        setConfirm(undefined);
      }
    }
  };
  const info = (field: Action) =>
    message?.field === field || busy === field ? (
      <Text variant="bodySmall" accessibilityLiveRegion="polite" color={message?.error ? 'danger' : 'textSecondary'}>
        {busy === field ? 'Guardando…' : message?.body}
      </Text>
    ) : null;

  if (!valid || !p || (online && profile.isFetching && !profile.isFetchedAfterMount))
    return (
      <>
        <Card style={{ gap: 12 }}>
          <Text variant="title">Preferencias de tu cuenta</Text>
          <Text color="textSecondary">
            {!online
              ? 'Conéctate para consultar tus preferencias.'
              : profile.isFetching
                ? 'Cargando preferencias…'
                : 'No pudimos consultar tus preferencias.'}
          </Text>
          {!profile.isFetching && <Button title="Actualizar preferencias" full disabled={!online} onPress={retry} />}
        </Card>
        <LegalLinks />
      </>
    );
  const push = pushPreference(p);
  return (
    <>
      {!online && (
        <Banner tone="warning" body="Estás sin conexión. Conéctate para cambiar las preferencias de tu cuenta." />
      )}
      <Card style={{ gap: 12 }}>
        <Text variant="title">Notificaciones</Text>
        {push === undefined ? (
          <Text color="textSecondary">No pudimos leer los avisos de tu cuenta.</Text>
        ) : (
          <ToggleRow
            title="Avisos de la app"
            body="Pagos, envíos y reclamos. Elige si quieres recibir estos avisos en tus dispositivos."
            value={push}
            testID="settings-push"
            disabled={locked}
            onChange={(v) => change('push', v)}
          />
        )}
        {info('push')}
        {push && Platform.OS !== 'web' && (
          <>
            <Text variant="bodySmall" color="textSecondary" testID="settings-push-status">
              {device ??
                (allowed === null
                  ? 'Comprobando los permisos de este teléfono…'
                  : allowed
                    ? 'El teléfono permite mostrar avisos.'
                    : 'Falta el permiso de este teléfono para mostrar avisos.')}
            </Text>
            {allowed === false && (
              <Button
                title="Activar en este teléfono"
                variant="secondary"
                size="sm"
                full
                disabled={locked}
                loading={busy === 'device'}
                onPress={() => change('device')}
              />
            )}
            {info('device')}
          </>
        )}
        <Divider />
        <ToggleRow
          title="Novedades por correo"
          body="Recibe ofertas y lanzamientos de MAYAMI."
          value={p.marketing_opt_in}
          disabled={locked}
          testID="settings-news"
          onChange={(v) => change('marketing', v)}
        />
        {info('marketing')}
      </Card>
      <Card style={{ gap: 12 }}>
        <Text variant="title">Privacidad</Text>
        <ToggleRow
          title="Recomendaciones personalizadas"
          body="Ordena las sugerencias según lo que ves y compras."
          value={p.personalization_enabled}
          disabled={locked}
          testID="settings-personalized"
          onChange={(v) => change('personalized', v)}
        />
        {info('personalized')}
        <Divider />
        <Text variant="bodySmall" color="textSecondary">
          Borra las visitas y la actividad que usamos para sugerirte productos.
        </Text>
        <Button
          title="Borrar mi historial de navegación"
          testID="clear-history"
          variant="secondary"
          size="sm"
          full
          disabled={locked}
          onPress={() => setConfirm('history')}
        />
        {info('history')}
        <Divider />
        <Button
          title="Bloqueos de opiniones"
          testID="manage-review-blocks"
          icon="eye-off"
          variant="secondary"
          full
          disabled={!!busy}
          onPress={() => openReviews({ kind: 'blocks' })}
        />
      </Card>
      {message?.refresh && (
        <Button
          title="Actualizar preferencias"
          full
          disabled={!online || !!busy}
          loading={profile.isFetching}
          onPress={retry}
        />
      )}
      <LegalLinks />
      <Card style={{ gap: 12 }}>
        <Text variant="title">Eliminar cuenta</Text>
        {deletion.data ? (
          <Banner
            tone="success"
            icon="circle-check"
            title={deletion.data.status === 'in_review' ? 'Solicitud en revisión' : 'Solicitud recibida'}
            body="Tu solicitud está pendiente de revisión. Enviarla no elimina los datos de inmediato. Te informaremos del resultado."
          />
        ) : deletion.isError ? (
          <>
            <Text color="textSecondary">No pudimos comprobar si ya hay una solicitud pendiente.</Text>
            <Button
              title="Revisar solicitud"
              variant="secondary"
              disabled={!online || deletion.isFetching}
              onPress={() => deletion.refetch()}
            />
          </>
        ) : deletion.isPending || deletion.isFetching ? (
          <Text color="textSecondary">
            {online ? 'Consultando el estado de tu cuenta…' : 'Conéctate para revisar tus solicitudes.'}
          </Text>
        ) : (
          <>
            <Text variant="bodySmall" color="textSecondary">
              Puedes solicitar que se eliminen tu cuenta y tus datos. Consulta qué información se conserva en «Eliminar
              cuenta y datos».
            </Text>
            <TextField
              label="Motivo (opcional)"
              value={reason}
              maxLength={500}
              editable={!busy}
              onChangeText={setReason}
            />
            <Button
              testID="request-deletion"
              title="Solicitar eliminación"
              variant="danger"
              full
              disabled={locked}
              onPress={() => setConfirm('deletion')}
            />
            {info('deletion')}
          </>
        )}
      </Card>
      <ConfirmSheet
        visible={!!confirm}
        testID={confirm === 'history' ? 'clear-history-sheet' : 'request-deletion-sheet'}
        title={confirm === 'history' ? '¿Borrar tu historial?' : '¿Solicitar la eliminación de tu cuenta?'}
        body={
          confirm === 'history'
            ? 'Se eliminará la actividad de navegación de tu cuenta. Conservarás tus pedidos, favoritos y carrito. Esta acción no se puede deshacer.'
            : 'Enviaremos una solicitud para revisión. Tu cuenta no se elimina de inmediato. Puede haber operaciones pendientes e información que deba conservarse.'
        }
        confirm={confirm === 'history' ? 'Sí, borrar historial' : 'Solicitar eliminación'}
        cancel={confirm === 'history' ? 'Conservar historial' : 'Conservar mi cuenta'}
        loading={!!busy}
        resolved={
          !busy && (locked || (confirm === 'deletion' && (!!deletion.data || deletion.isError || deletion.isFetching)))
        }
        error={!online ? 'Necesitas conexión para continuar.' : undefined}
        onConfirm={() => {
          if (confirm) void change(confirm);
        }}
        onClose={() => {
          if (!pending.current) setConfirm(undefined);
        }}
      />
    </>
  );
}

function ToggleRow({
  title,
  body,
  value,
  disabled,
  onChange,
  testID,
}: {
  title: string;
  body: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="subtitle" style={{ fontSize: 15 }}>
          {title}
        </Text>
        <Text variant="bodySmall" color="textSecondary">
          {body}
        </Text>
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={title}
        accessibilityHint={body}
        disabled={disabled}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: t.colors.brand, false: t.colors.borderStrong }}
        thumbColor={t.colors.surface}
        ios_backgroundColor={t.colors.borderStrong}
      />
    </View>
  );
}
