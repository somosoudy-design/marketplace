'use client';
import { Fragment, Suspense, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { planFromSearch, withPlan } from '@kora/core';
import { safeReturnPath } from '@/lib/auth-return';
import { useAccount } from '@/lib/providers';
import { BuyerLogin } from './buyer-login';
type BuyerProps = { children: (buyerId: string) => ReactNode; guestTitle?: string };
export function Buyer({ children, guestTitle }: BuyerProps) {
  return <Suspense fallback={<section className="state" role="status">Cargando tu cuenta…</section>}><BuyerSession guestTitle={guestTitle}>{children}</BuyerSession></Suspense>;
}
function BuyerSession({ children, guestTitle }: BuyerProps) {
  const { session, ready } = useAccount();
  const path = usePathname();
  const search = useSearchParams();
  // Only the public plan preference survives direct checkout authentication.
  const back = path === '/checkout' ? withPlan(path, planFromSearch(new URLSearchParams(search.toString()))) : safeReturnPath(path);
  if (!ready)
    return (
      <section className="state" role="status">
        Cargando tu cuenta…
      </section>
    );
  if (!session) return <BuyerLogin key={back} title={guestTitle} back={back} />;
  return <Fragment key={session.user.id}>{children(session.user.id)}</Fragment>;
}
export function QueryError({ error, retry }: { error: Error | null; retry: () => void }) {
  return (
    <div className="notice error" role="alert">
      <p>{error?.message || 'No pudimos actualizar la información.'}</p>
      <button type="button" className="button secondary" onClick={retry}>
        Volver a intentar
      </button>
    </div>
  );
}
