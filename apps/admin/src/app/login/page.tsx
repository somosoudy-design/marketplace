'use client';
import { ArrowLeft, ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button, Input, Notice } from '@/components/ui';
import { authErrorMessage, useAuth } from '@/lib/auth';
import { panelHome, safePanelReturn } from '@/lib/panel-navigation';
import { isConfigured } from '@/lib/env';
import { BrandMark } from '@/components/BrandMark';

export default function LoginPage() {
  const { signIn, session, ready, isAdmin, isSeller, accessError, signOutUnconfirmed } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const unavailable = !ready || !isConfigured || !!session;

  useEffect(() => {
    if (!ready || !session) return;
    const requested = safePanelReturn(new URLSearchParams(window.location.search).get('returnTo'));
    router.replace(requested ?? (accessError ? '/' : panelHome(isAdmin, isSeller)));
  }, [ready, session, router, isAdmin, isSeller, accessError]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current || !isConfigured || session || !ready) return;
    if (navigator.onLine === false) {
      setShow(false);
      setError('Sin conexión. Cuando vuelva, pulsa «Entrar».');
      return;
    }
    submitting.current = true;
    setBusy(true);
    setShow(false);
    setError(null);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(authErrorMessage(err));
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <main className="panel-access">
      <div className="w-full max-w-[424px]">
        <form method="post" onSubmit={submit} aria-labelledby="panel-title" className="panel-access-form">
          <header className="text-center">
            <BrandMark access />
            <h1 id="panel-title" className="font-display mt-4 text-[26px] leading-tight">
              Accede a tu panel
            </h1>
            <p className="mt-1.5 text-sm text-ink-2">Para administradores y vendedores</p>
          </header>
          <noscript>
            <p>Para entrar al panel, activa JavaScript y vuelve a cargar esta página.</p>
          </noscript>
          {signOutUnconfirmed && (
            <Notice tone="warning" title="Sesión cerrada en este dispositivo">
              No pudimos confirmar el cierre en otros dispositivos.
            </Notice>
          )}
          {!isConfigured && (
            <Notice tone="warning" title="Acceso no disponible">
              El panel aún no está conectado. Intenta más tarde.
            </Notice>
          )}
          <div className="grid gap-2">
            <label className="text-sm font-semibold" htmlFor="panel-email">
              Correo
            </label>
            <Input
              id="panel-email"
              name="email"
              disabled={unavailable}
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              inputMode="email"
              spellCheck={false}
              required
              value={email}
              readOnly={busy}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-semibold" htmlFor="panel-password">
              Contraseña
            </label>
            <div className="relative">
              <Input
                id="panel-password"
                name="password"
                disabled={unavailable}
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                required
                readOnly={busy}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
              />
              <button
                className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-ink-2 hover:text-brand"
                type="button"
                aria-controls="panel-password"
                aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                disabled={busy || unavailable}
                onClick={() => setShow((s) => !s)}
              >
                {show ? <EyeOff aria-hidden size={19} /> : <Eye aria-hidden size={19} />}
              </button>
            </div>
            <a
              href="https://mayami.app/recuperar"
              target="_blank"
              rel="noopener noreferrer"
              className="-my-2 inline-flex min-h-11 items-center justify-self-end gap-1 text-sm font-semibold text-brand hover:underline"
            >
              ¿Olvidaste tu contraseña?
              <ArrowUpRight size={15} aria-hidden />
              <span className="sr-only">Abre la recuperación de MAYAMI en otra pestaña</span>
            </a>
          </div>
          {error && <Notice tone="danger">{error}</Notice>}
          <Button type="submit" loading={busy} disabled={unavailable} className="w-full">
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
        <div className="mt-3 text-center">
          <a
            href="https://mayami.app"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-ink-2 hover:text-brand"
          >
            <ArrowLeft size={16} aria-hidden />
            Ir a la tienda
          </a>
        </div>
      </div>
    </main>
  );
}
