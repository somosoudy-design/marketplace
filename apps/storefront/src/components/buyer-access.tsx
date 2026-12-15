'use client';

import { useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BrandMark } from './brand-mark';
import { Eye, EyeOff, CircleHelp, ShoppingCart, ArrowLeft, ArrowRight } from 'lucide-react';
import { guestReturnPath } from '@/lib/auth-return';
import './buyer-access.css';

export function GuestReturn({ back }: { back: string }) {
  const href = guestReturnPath(back);
  const route = href.split(/[?#]/)[0] ?? '';
  const label = route === '/carrito' ? 'Volver al carrito'
    : route.startsWith('/p/') ? 'Volver al producto'
    : route.startsWith('/tienda/') ? 'Volver a la tienda'
    : route === '/favoritos' ? 'Volver a favoritos'
    : route === '/buscar' && href.includes('?') ? 'Volver a los resultados' : null;
  return <Link prefetch={false} className="access-guest" href={href}>
    {route === '/carrito' ? <ShoppingCart size={16} aria-hidden="true" />
      : label && <ArrowLeft size={16} aria-hidden="true" />}
    {label ?? 'Seguir como invitado'}
    {!label && <ArrowRight size={15} aria-hidden="true" />}
  </Link>;
}

export function BuyerAccess({ children }: { children: ReactNode }) {
  return (
    <div className="buyer-access">
      <div className="access-cover">
        <Link href="/" prefetch={false} aria-label="MAYAMI, inicio"><BrandMark inverse /></Link>
        <Link href="/contacto" prefetch={false} aria-label="Ayuda"><CircleHelp size={22} aria-hidden="true" /></Link>
      </div>
      <div className="buyer-access-panel">
        <div className="buyer-access-content">{children}</div>
        <div className="buyer-access-art" aria-hidden="true" />
      </div>
    </div>
  );
}

export function AccessHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="buyer-access-heading">
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}

export function AccessPassword({ value, onChange, disabled, creating = false, recovery }: {
  value: string;
  onChange(value: string): void;
  disabled: boolean;
  creating?: boolean;
  recovery?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="access-field">
      <div className="access-password-label">
        <label htmlFor={id}>Contraseña</label>
        {recovery}
      </div>
      <div className="access-password">
        <input id={id} type={visible ? 'text' : 'password'} required spellCheck={false} autoCapitalize="none" autoCorrect="off"
          autoComplete={creating ? 'new-password' : 'current-password'}
          minLength={creating ? 8 : undefined} value={value} disabled={disabled}
          aria-describedby={creating ? id + '-help' : undefined}
          onChange={(event) => onChange(event.target.value)} />
        <button type="button" disabled={disabled} aria-controls={id}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setVisible(!visible)}>
          <Icon aria-hidden="true" size={19} strokeWidth={1.75} />
        </button>
      </div>
      {creating && <small id={id + '-help'}>Mínimo 8 caracteres con letras y números.</small>}
    </div>
  );
}
