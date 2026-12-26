'use client';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Check, ChevronLeft, ChevronRight, Copy, Mail, Package } from 'lucide-react';
import { brand, publicBrandLink } from '../../../../config/brand-presentation';

type SupportOrigin = { href: string; label: string; product?: string };

export function supportOrigin(from: string | null): SupportOrigin {
  if (from === '/carrito') return { href: from, label: 'Volver al carrito' };
  if (from === '/pedidos') return { href: from, label: 'Volver a mis pedidos' };
  // Only public catalog links can appear in the email. Never include the current URL or order data.
  if (from && /^\/p\/i\/[A-Za-z0-9_-]{21}[AQgw](?:\?v=[A-Za-z0-9_-]{21}[AQgw])?$/.test(from)) {
    return { href: from, label: 'Volver al producto', product: publicBrandLink(from) };
  }
  return { href: '/', label: 'Volver a MAYAMI' };
}

export function SupportIntro({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<SupportOptions from={null}>{children}</SupportOptions>}>
      <FromCurrentPage>{children}</FromCurrentPage>
    </Suspense>
  );
}

function FromCurrentPage({ children }: { children: ReactNode }) {
  const search = useSearchParams();
  return <SupportOptions from={search.get('desde')}>{children}</SupportOptions>;
}

export function SupportOptions({ children, from }: { children: ReactNode; from: string | null }) {
  const source = supportOrigin(from);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const message = source.product
    ? '?' +
      new URLSearchParams({
        subject: 'Consulta sobre un producto de MAYAMI',
        body: 'Hola, tengo una consulta sobre este producto.\r\n' + source.product + '\r\n\r\n',
      })
        .toString()
        .replaceAll('+', '%20')
    : '';
  useEffect(() => {
    if (copy !== 'copied') return;
    const timer = window.setTimeout(() => setCopy('idle'), 3000);
    return () => window.clearTimeout(timer);
  }, [copy]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(brand.supportEmail);
      setCopy('copied');
    } catch {
      setCopy('manual');
    }
  }
  return (
    <>
      <Link prefetch={false} className="text-link" href={source.href}>
        <ChevronLeft size={17} aria-hidden="true" />
        {source.label}
      </Link>
      {children}
      <nav
        className={'information-actions support-actions' + (source.href === '/pedidos' ? ' support-from-orders' : '')}
        aria-label="Opciones de ayuda"
      >
        <div className="support-email">
          <a href={'mailto:' + brand.supportEmail + message} title="Escribir a soporte">
            <Mail size={18} aria-hidden="true" />
            {brand.supportEmail}
          </a>
          <button type="button" aria-label="Copiar correo de soporte" title="Copiar correo" onClick={copyEmail}>
            {copy === 'copied' ? <Check size={18} /> : <Copy size={18} />}
          </button>
        </div>
        {source.href !== '/pedidos' && (
          <Link prefetch={false} href="/pedidos">
            <Package size={18} aria-hidden="true" />
            Consultar mis pedidos
            <ChevronRight size={17} aria-hidden="true" />
          </Link>
        )}
      </nav>
      <p className="support-feedback" role="status">
        {copy === 'copied' ? 'Correo copiado' : copy === 'manual' ? 'Selecciona y copia la dirección' : ''}
        {copy === 'manual' && (
          <input
            readOnly
            aria-label="Correo de soporte"
            value={brand.supportEmail}
            onFocus={(event) => event.currentTarget.select()}
          />
        )}
      </p>
      {source.product && (
        <p className="support-context">
          El correo incluirá el enlace del producto. Podrás revisarlo antes de enviarlo.
        </p>
      )}
    </>
  );
}
