'use client';

import { RefreshCw } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { PanelMessage } from './PanelMessage';
import { PanelExit } from './PanelExit';
import { Button } from './ui';

/** Verification failures are different from a confirmed absence of roles. */
export function AccessProblem() {
  const { retryAccess, checkingAccess, accessPaused } = useAuth();
  if (accessPaused) {
    return (
      <PanelMessage heading="Sin conexión" message="Comprobaremos tu acceso cuando vuelvas a tener internet.">
        <PanelExit />
      </PanelMessage>
    );
  }
  return (
    <PanelMessage
      heading="No pudimos comprobar tu acceso"
      message="Revisa tu conexión y vuelve a intentarlo con esta cuenta."
    >
      <Button type="button" icon={RefreshCw} loading={checkingAccess} onClick={retryAccess}>
        {checkingAccess ? 'Comprobando…' : 'Volver a intentar'}
      </Button>
      <PanelExit />
    </PanelMessage>
  );
}
