'use client';

import { useId, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BrandMark } from './brand-mark';
import { Eye, EyeOff, CircleHelp, ShoppingCart, ArrowLeft, ArrowRight } from 'lucide-react';
import { guestReturnPath } from '@/lib/auth-return';
import './buyer-access.css';

/** Public copy only. Never echo URL parameters, order identifiers or account data. */
export function accessContext(back: string) {
  const [path = '', query] = back.split('?');
  const section = new URLSearchParams(query).get('section');
  const purchaseAccount = 'Usa la cuenta con la que hiciste la compra.';
  if (path === '/checkout') return {
    title: 'Continúa tu compra', login: 'Entra para elegir la entrega y revisar el total.',
    register: 'Crea tu cuenta para continuar con tu compra.',
  };
  if (path === '/pedidos' || path.startsWith('/pedidos/')) return {
    title: path === '/pedidos' ? 'Consulta tus pedidos' : 'Consulta tu pedido',
    login: purchaseAccount, register: 'Para ver pedidos anteriores, entra con la cuenta que usaste al comprar.',
  };
  if (path.startsWith('/pagar/')) return {
    title: 'Revisa tu pago', login: purchaseAccount, register: 'Para consultar el pago, usa la cuenta de la compra.',
  };
  if (path === '/cuenta/preferencias') return {
    title: 'Preferencias y privacidad', login: 'Entra para elegir los avisos y las sugerencias de tu cuenta.',
    register: 'Elige los avisos y las sugerencias de tu cuenta.',
  };
  if (path === '/notificaciones') return {
    title: 'Tus notificaciones', login: 'Entra para ver los avisos sobre tus compras.',
    register: 'Recibe avisos sobre tus compras en MAYAMI.',
  };
  if (path === '/direcciones') return {
    title: 'Tus direcciones', login: 'Entra para consultar o cambiar tus direcciones de entrega.',
    register: 'Guarda tus direcciones para usarlas al comprar.',
  };
  if (path.startsWith('/p/') && section === 'preguntas') return {
    title: 'Pregunta a la tienda', login: 'Entra para escribir tu pregunta en la ficha del producto.',
    register: 'Después de registrarte podrás preguntar a la tienda.',
  };
  if (path.startsWith('/p/') && section === 'opiniones') return {
    title: 'Califica tu compra', login: purchaseAccount, register: 'Para calificar un pedido, usa la cuenta de la compra.',
  };
  if (path === '/favoritos') return {
    title: 'Tus favoritos', login: 'Entra para ver tus favoritos en otros dispositivos.',
    register: 'Consulta tus favoritos desde cualquier dispositivo.',
  };
  if (path.startsWith('/tienda/')) return {
    title: 'Sigue la tienda', login: 'Entra y vuelve a la tienda para seguirla.',
    register: 'Al terminar podrás volver a la tienda y seguirla.',
  };
  if (path === '/carrito') return {
    title: 'Guarda tu carrito', login: 'Entra para consultar tu carrito desde otro dispositivo.',
    register: 'Continúa con tu carrito desde otros dispositivos.',
  };
  return {
    title: 'Entra a tu cuenta', login: 'Sigue tus pedidos y guarda tus favoritos.',
    register: 'Guarda tus favoritos y sigue cada compra.',
  };
}

export function GuestReturn({ back }: { back: string }) {
  const href = guestReturnPath(back);
  const route = href.split(/[?#]/)[0] ?? '';
  const label = route === '/carrito' ? 'Volver al carrito'
    : route.startsWith('/p/') ? 'Volver al producto'
    : route.startsWith('/tienda/') ? 'Volver a la tienda'
    : route === '/favoritos' ? 'Volver a favoritos'
    : route === '/buscar' && href.includes('?') ? 'Volver a los resultados'
    : /^\/(?:pedidos|pagar|direcciones|notificaciones)(?:\/|\?|$)/.test(back) ? 'Ir al catálogo' : null;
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
        <div className="buyer-access-art" aria-hidden="true"><BrandMark inverse /></div>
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
