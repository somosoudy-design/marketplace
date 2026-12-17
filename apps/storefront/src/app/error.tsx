'use client';
import Link from 'next/link';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const [retrying, start] = useTransition();
  const router = useRouter();
  return <section className="state recovery-page" role="alert">
    <RefreshCw size={30} aria-hidden="true" />
    <h1>No pudimos abrir esta página</h1>
    <p>Revisa tu conexión e inténtalo de nuevo.</p>
    <button className="button" disabled={retrying} aria-busy={retrying}
      onClick={() => start(() => { router.refresh(); reset(); })}>
      {retrying ? 'Cargando…' : 'Volver a intentar'}
    </button>
    <Link className="text-link" href="/" prefetch={false}>Volver al inicio</Link>
  </section>;
}
