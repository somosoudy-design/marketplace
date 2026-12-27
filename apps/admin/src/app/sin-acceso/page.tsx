'use client';
import { ArrowRight, UserRound } from 'lucide-react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loading } from '@/components/ui';
import { PanelMessage } from '@/components/PanelMessage';
import { PanelExit } from '@/components/PanelExit';
import { AccessProblem } from '@/components/AccessProblem';
import { useAuth } from '@/lib/auth';
import { panelHome } from '@/lib/panel-navigation';

export default function NoAccess() {
  const { email, ready, session, isAdmin, isSeller, accessError } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!ready || accessError) return;
    if (!session) router.replace('/login');
    else if (isAdmin || isSeller) router.replace(panelHome(isAdmin, isSeller));
  }, [ready, session, isAdmin, isSeller, accessError, router]);
  if (accessError) return <AccessProblem />;
  if (!ready || !session || isAdmin || isSeller) return <Loading rows={2} />;
  return (
    <PanelMessage
      heading="Tu cuenta no tiene acceso al panel"
      message="Puedes seguir comprando en MAYAMI. Para administrar una tienda, entra con la cuenta que recibió la invitación."
      detail={email ? <p className="panel-current-email"><UserRound size={18} aria-hidden="true" /><span>{email}</span></p> : null}>
      <a className="panel-message-link panel-message-primary" href="https://mayami.app/cuenta">
        Volver a MAYAMI <ArrowRight size={18} aria-hidden="true" />
      </a>
      <PanelExit />
    </PanelMessage>
  );
}
