'use client';
import { Suspense, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Heart, ShoppingBag, ShoppingCart, CircleHelp, LogOut, ArrowRight, UserRound, Bell, MapPin, SlidersHorizontal } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { browser } from '@/lib/browser';
import { BuyerLogin } from '@/components/buyer-login';
import { StoreAccountLinks } from '@/components/store-account-links';
import { configured } from '@/lib/env';
import { useAccount } from '@/lib/providers';
import { safeReturnPath } from '@/lib/auth-return';
import './account.css';

function Account() {
  const { session, ready } = useAccount();
  const router = useRouter();
  const params = useSearchParams();
  const alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const requested = params.get('volver') ?? '/cuenta';
  // Only same-origin application paths. Prevent scheme-relative redirects and backslash URL tricks.
  const back = safeReturnPath(requested);
  const actor = session?.user.id;
  const leaving = useRef(false);
  const logout = useMutation({
    // A user on a shared device must not have a pending logout applied to a later session.
    networkMode: 'always',
    retry: false,
    mutationFn: async (expected: string) => {
      const { client, runtime } = browser();
      const { error } = await runtime.primary(async () => {
        if (!alive.current || !(await runtime.currentActor(expected)) || !alive.current)
          throw new Error('La sesión cambió.');
        return client.auth.signOut();
      });
      if (error) throw error;
    },
    onSettled: () => { leaving.current = false; },
    onSuccess: () => {
      if (!alive.current) return;
      if (window.location.pathname + window.location.search !== '/cuenta') router.replace('/cuenta');
      else window.scrollTo({ top: 0, behavior: 'instant' });
    },
  });
  const { reset: clearExitResult, isError: unconfirmed } = logout;
  useEffect(() => {
    if (actor) clearExitResult();
  }, [actor, clearExitResult]);
  useEffect(() => {
    if (!actor && unconfirmed) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [actor, unconfirmed]);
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
            <h1 id="account-heading" tabIndex={-1}>Mi cuenta</h1>
            {session.user.email && <p>{session.user.email}</p>}
          </div>
          <Link href="/cuenta/preferencias" prefetch={false} className="account-preferences">
            <SlidersHorizontal size={18} aria-hidden="true" />
            Preferencias
          </Link>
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
          <button type="button" className="button secondary" aria-busy={logout.isPending} disabled={logout.isPending} onClick={() => {
            if (leaving.current || !actor) return;
            leaving.current = true;
            logout.mutate(actor);
          }}>
            <LogOut size={17} aria-hidden="true" />
            {logout.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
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
  return <BuyerLogin key={back} back={back} localExit={unconfirmed} onSignedIn={() => {
    // The session can update before the email mutation completes.
    if (!alive.current) return;
    if (back !== window.location.pathname + window.location.search) router.replace(back);
    else requestAnimationFrame(() => {
      if (!alive.current || back !== window.location.pathname + window.location.search) return;
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('account-heading')?.focus({ preventScroll: true });
    });
  }} />;
}
export default function Page() {
  return (
    <Suspense>
      <Account />
    </Suspense>
  );
}
