import { LegalLinks } from '@/components/account/LegalLinks';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfilePhoto } from '@/components/account/ProfilePhoto';
import { MAX_CONTENT } from '@/components/catalog/ProductGrid';
import { RatePill } from '@/components/RateSheet';
import { Button } from '@/components/ui/Button';
import { Banner } from '@/components/ui/States';
import { Icon } from '@/components/ui/Icon';
import { Card, Divider, ListRow } from '@/components/ui/Layout';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import { brand } from '@/lib/brand';
import { useFavorites, useOrders, useProfile, useSupport, useUnreadCount } from '@/lib/hooks';
import { useSellerAccess } from '@/lib/seller';
import { useOnline } from '@/lib/query';
import { useTheme } from '@/theme';
import { authTarget } from '@/lib/auth-navigation';

import { panelOrigin as PANEL_URL } from '@/lib/panel-url';
// Builds made before the web panel is published say so instead of a row that does nothing.
const PANEL_PENDING = 'El panel web todavía no está publicado para esta versión';

export default function AccountScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const scroll = useRef<ScrollView>(null);
  const closing = useRef(false);
  const generation = useRef(0);
  const [signingOut, setSigningOut] = useState(false);
  const actor = user?.id;
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [lastActor, setLastActor] = useState(actor);
  if (lastActor !== actor) {
    setLastActor(actor);
    if (actor) setUnconfirmed(false);
  }
  useEffect(() => {
    if (actor) generation.current++;
    else scroll.current?.scrollTo({ y: 0, animated: false });
  }, [actor]);
  const exit = async () => {
    if (closing.current || !actor) return;
    const current = generation.current;
    closing.current = true;
    setSigningOut(true);
    setUnconfirmed(false);
    try {
      await signOut();
    } catch {
      // The SDK can remove the local session even if the server failed to respond.
      if (generation.current === current) setUnconfirmed(true);
    } finally {
      closing.current = false;
      setSigningOut(false);
    }
  };
  const access = useSellerAccess();
  const online = useOnline();
  const hasStores = !access.isError && !!access.data?.stores.length;
  const isAdmin = !access.isError && !!access.data?.isAdmin;
  const profile = useProfile();
  const orders = useOrders();
  const unread = useUnreadCount();
  const support = useSupport();
  const [mailFailed, setMailFailed] = useState(false);
  const configuredEmail = typeof support.data?.email === 'string' ? support.data.email.trim() : '';
  const supportEmail = /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(configuredEmail) ? configuredEmail : brand.supportEmail;
  const hours = typeof support.data?.hours === 'string' ? support.data.hours.trim() : '';
  const fav = useFavorites();
  const open = (orders.data ?? []).filter((o) => o.status === 'placed' || o.status === 'in_progress').length;

  return (
    <ScrollView ref={scroll} style={{ flex: 1, backgroundColor: t.colors.background }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 48, paddingHorizontal: 16, gap: 18, width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center' }}>
      <Text variant="displayL">Cuenta</Text>
      {!actor && unconfirmed ? (
        <View accessibilityRole="alert" testID="account-exit-local">
          <Banner tone="warning" icon="circle-alert" title="Sesión cerrada en este dispositivo" body="No pudimos confirmar el cierre en otros dispositivos." />
        </View>
      ) : null}
      {!user ? (
        <>
          <Card style={{ gap: 14, padding: 20 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: t.colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="user" size={26} color={t.colors.brand} />
            </View>
            <Text variant="title">Entra para comprar y seguir tus pedidos</Text>
            <Text color="textSecondary">Guarda direcciones, paga en bolívares o dólares y recibe avisos de cada entrega.</Text>
            <Button testID="account-sign-in" title="Iniciar sesión" full onPress={() => router.push(authTarget('/sign-in', '/account'))} />
            <Button title="Crear cuenta" variant="secondary" full onPress={() => router.push(authTarget('/sign-up', '/account'))} />
          </Card>
          <Card padded={false}>
            <ListRow testID="account-favorites" icon="heart" title="Favoritos" subtitle={fav.ids.size ? (fav.ids.size === 1 ? '1 producto guardado' : `${fav.ids.size} productos guardados`) : 'Lo que guardas con el corazón'} onPress={() => router.push('/favorites')} />
          </Card>
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <ProfilePhoto key={user.id} userId={user.id} name={profile.data?.full_name ?? user.email ?? ''} path={profile.data?.avatar_path ?? null} />
            <View style={{ flex: 1 }}>
              <Text variant="title" testID="account-name">{profile.data?.full_name ?? 'Tu cuenta'}</Text>
              <Text variant="bodySmall" color="textMuted">{user.email}</Text>
            </View>
          </View>
          <Text variant="overline" color="textSecondary" testID="account-purchases-heading">Tus compras</Text>
          <Card padded={false}>
            <ListRow testID="account-orders" icon="receipt" title="Mis pedidos" subtitle={open ? `${open} en curso` : 'Historial y seguimiento'} onPress={() => router.push('/orders')} />
            <Divider inset={68} />
            <ListRow testID="account-favorites" icon="heart" title="Favoritos" subtitle={fav.ids.size ? (fav.ids.size === 1 ? '1 producto guardado' : `${fav.ids.size} productos guardados`) : 'Lo que guardas con el corazón'} onPress={() => router.push('/favorites')} />
            <Divider inset={68} />
            <ListRow icon="map-pin" title="Direcciones" subtitle="Dónde recibes tus compras" onPress={() => router.push('/addresses')} />
            <Divider inset={68} />
            <ListRow icon="bell" title="Notificaciones" value={unread ? (unread === 1 ? '1 nueva' : `${unread} nuevas`) : undefined} onPress={() => router.push('/notifications')} />
          </Card>
          {hasStores || isAdmin ? (
            <View style={{ gap: 12 }}>
            <Text variant="overline" color="textSecondary" testID="account-business-heading">Tu negocio</Text>
            <Card padded={false}>
              {hasStores ? (
                <ListRow testID="account-my-store" icon="store" title="Mi tienda" subtitle={`Tu negocio dentro de ${brand.name}`} onPress={() => router.push('/my-store')} />
              ) : null}
              {hasStores && isAdmin ? <Divider inset={68} /> : null}
              {isAdmin ? <ListRow testID="account-admin" icon="shield-check" title="Administración de MAYAMI" subtitle={PANEL_URL ? 'Panel web de operaciones' : PANEL_PENDING} onPress={PANEL_URL ? () => openPanel('/admin') : undefined} /> : null}
            </Card>
            </View>
          ) : null}
          {access.isError ? <Card style={{ gap: 10 }}><Text variant="bodySmall" color="textSecondary">No pudimos comprobar tus accesos de tienda y administración.</Text><Button title="Reintentar accesos" variant="secondary" full onPress={() => access.refetch()} /></Card> : !online && !access.data ? <Text variant="bodySmall" color="textSecondary">Tus accesos de tienda se consultan cuando vuelva la conexión.</Text> : null}
        </>
      )}
      {user ? <Text variant="overline" color="textSecondary">Cuenta y ayuda</Text> : null}
      <Card padded={false}>
        <ListRow icon="settings" title="Preferencias y privacidad" subtitle={user ? "Tema, avisos y datos de tu cuenta" : "Apariencia y privacidad"} onPress={() => router.push('/settings')} /><Divider inset={68} />
        <ListRow
          icon="circle-question-mark"
          title="Ayuda"
          testID="account-help"
          subtitle={[supportEmail, hours].filter(Boolean).join(' · ')}
          onPress={() => { setMailFailed(false); void Linking.openURL(`mailto:${supportEmail}`).catch(() => setMailFailed(true)); }}
        />
        {mailFailed && <Text variant="bodySmall" color="textSecondary" selectable accessibilityLiveRegion="polite" style={{ padding: 16 }}>No pudimos abrir el correo. Puedes escribirnos a {supportEmail}.</Text>}
      </Card>
      <LegalLinks />
      {/* the bolívar reference rate lives here and next to prices, not on the store front */}
      <RatePill testID="account-rate" />
      {user ? (
        <View style={{ gap: 8 }}>
          {unconfirmed && (
            <Banner tone="danger" icon="circle-alert" body="No pudimos cerrar la sesión. Revisa tu conexión y vuelve a intentarlo." />
          )}
          <Button testID="account-sign-out" title={signingOut ? 'Cerrando sesión…' : 'Cerrar sesión'} variant="ghost" icon="log-out" loading={signingOut} onPress={exit} />
        </View>
      ) : null}
      <Text variant="caption" color="textMuted" align="center" onPress={() => router.push('/diagnostico')} testID="app-version">
        {brand.name} · versión {Constants.expoConfig?.version ?? '0.1.0'}
        {/* which EAS Update is running, so a tester can tell whether the latest one arrived */}
        {Updates.isEnabled && !Updates.isEmbeddedLaunch && Updates.updateId
          ? ` · actualización ${Updates.updateId.slice(0, 8)}${Updates.createdAt ? ` del ${Updates.createdAt.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })}` : ''}`
          : ''}
      </Text>
    </ScrollView>
  );
}

function openPanel(path: string) {
  WebBrowser.openBrowserAsync(`${PANEL_URL}${path}`).catch(() => undefined);
}
