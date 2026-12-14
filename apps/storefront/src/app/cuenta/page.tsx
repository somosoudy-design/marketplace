'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Heart, ShoppingBag, ShoppingCart, CircleHelp, LogOut, ArrowRight, UserRound, Bell, MapPin } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { browser } from '@/lib/browser';
import { AccessHeading, AccessPassword, BuyerAccess } from '@/components/buyer-access';
import { GoogleAccessButton } from '@/components/google-access-button';
import { StoreAccountLinks } from '@/components/store-account-links';
import { configured } from '@/lib/env';
import { useAccount } from '@/lib/providers';
import { toAppError } from '@kora/core';
import { authHref, guestReturnPath, safeReturnPath } from '@/lib/auth-return';
import './account.css';

function Account() {
  const { session, ready } = useAccount();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const requested = params.get('volver') ?? '/cuenta';
  // Only same-origin application paths. Prevent scheme-relative redirects and backslash URL tricks.
  const back = safeReturnPath(requested);
  const login = useMutation({
    mutationFn: async () => {
      if (!alive.current) throw new Error('El inicio de sesión se canceló.');
      const { error } = await browser().runtime.primary(() => browser().client.auth.signInWithPassword({ email: email.trim(), password }));
      if (error) throw error;
    },
    onSuccess: () => {
      if (!alive.current) return;
      setPassword('');
      if (back !== window.location.pathname + window.location.search) router.replace(back);
    },
  });
  const logout = useMutation({
    mutationFn: async () => {
      const { error } = await browser().runtime.primary(() => browser().client.auth.signOut());
      if (error) throw error;
    },
    onSuccess: () => {
      if (!alive.current) return;
      if (window.location.pathname + window.location.search !== '/cuenta') router.replace('/cuenta');
    },
  });
  if (!configured)
    return (
      <section className="state">
        <h1>Conexión pendiente</h1>
        <p>El acceso a tu cuenta no está disponible en este momento. Vuelve a intentarlo más tarde.</p>
      </section>
    );
  if (!ready)
    return (
      <section className="state" role="status">
        Cargando tu cuenta…
      </section>
    );
  if (session)
    return (
      <div className="wrap account-page buyer-dashboard">
        <header className="buyer-heading">
          <UserRound size={26} aria-hidden="true" />
          <div>
            <h1>Mi cuenta</h1>
            {session.user.email && <p>{session.user.email}</p>}
          </div>
        </header>
        <nav className="account-options" aria-label="Compras y servicios">
          <Link prefetch={false} href="/pedidos">
            <ShoppingBag />
            <div>
              <h2>Mis pedidos</h2>
              <p>Pagos, entregas y seguimiento.</p>
            </div>
            <ArrowRight />
          </Link>
          <Link prefetch={false} href="/direcciones">
            <MapPin />
            <div>
              <h2>Mis direcciones</h2>
              <p>Elige dónde recibir tus compras.</p>
            </div>
            <ArrowRight />
          </Link>
          <Link prefetch={false} href="/notificaciones">
            <Bell />
            <div>
              <h2>Notificaciones</h2>
              <p>Novedades de tus pedidos y pagos.</p>
            </div>
            <ArrowRight />
          </Link>
          <Link prefetch={false} href="/favoritos">
            <Heart />
            <div>
              <h2>Favoritos</h2>
              <p>Vuelve a los productos que guardaste.</p>
            </div>
            <ArrowRight />
          </Link>
          <Link prefetch={false} href="/carrito">
            <ShoppingCart />
            <div>
              <h2>Mi carrito</h2>
              <p>Revisa los productos y el total.</p>
            </div>
            <ArrowRight />
          </Link>
          <Link prefetch={false} href="/contacto">
            <CircleHelp />
            <div>
              <h2>Ayuda</h2>
              <p>Contacta con el equipo de MAYAMI.</p>
            </div>
            <ArrowRight />
          </Link>
        </nav>
        <StoreAccountLinks />
        <section className="buyer-settings" aria-label="Gestión de cuenta">
          <button className="button secondary" disabled={logout.isPending} onClick={() => logout.mutate()}>
            <LogOut size={17} />
            {logout.isPaused ? 'Esperando conexión…' : logout.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
          <Link prefetch={false} href="/eliminar-cuenta">Eliminar cuenta</Link>
        </section>
        {logout.isError && (
          <p role="alert" className="error">
            No pudimos cerrar la sesión. Inténtalo de nuevo.
          </p>
        )}
      </div>
    );
  const error = login.isError
    ? /invalid login credentials/i.test(login.error.message)
      ? 'Correo o contraseña incorrectos.'
      : /email not confirmed/i.test(login.error.message)
        ? 'Confirma tu correo para continuar.'
        : toAppError(login.error).message
    : '';
  const guestPath = guestReturnPath(back);
  const returnsToCart = guestPath.split(/[?#]/)[0] === '/carrito';
  return (
    <BuyerAccess>
      <AccessHeading title="Entra a tu cuenta">
        {back.split('?')[0] === '/checkout'
          ? 'Ingresa para continuar con tu compra.'
          : 'Sigue tus pedidos y guarda tus favoritos.'}
      </AccessHeading>
      <GoogleAccessButton purpose="login" returnTo={back} disabled={login.isPending} onBusyChange={setGoogleBusy}>
        <form method="post" className="buyer-access-form" onSubmit={(event) => {
          event.preventDefault();
          if (!login.isPending && !googleBusy) login.mutate();
        }}>
          <label className="access-field">
            Correo electrónico
            <input type="email" autoComplete="username" required value={email}
              disabled={login.isPending || googleBusy} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <AccessPassword value={password} onChange={setPassword} disabled={login.isPending || googleBusy}
            recovery={<Link prefetch={false} href={authHref('/recuperar', back)}>¿Olvidaste tu contraseña?</Link>} />
          {login.isPaused && <p role="status">Sin conexión. El inicio de sesión continuará al reconectar.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button access-submit" aria-busy={login.isPending} disabled={login.isPending || googleBusy}>
            {login.isPaused ? 'Esperando conexión…' : login.isPending ? 'Ingresando…' : 'Ingresar'} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
      </GoogleAccessButton>
      <p className="access-switch">¿Aún no tienes cuenta? <Link prefetch={false} href={authHref('/registro', back)}>Crear una cuenta</Link></p>
      <Link prefetch={false} className="access-guest" href={guestPath}>
        {returnsToCart ? <><ShoppingCart size={16} aria-hidden="true" /> Volver al carrito</> :
          <>Seguir como invitado <ArrowRight size={15} aria-hidden="true" /></>}
      </Link>
    </BuyerAccess>
  );
}
export default function Page() {
  return (
    <Suspense>
      <Account />
    </Suspense>
  );
}
