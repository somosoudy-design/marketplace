'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { Button, LinkButton } from '@/components/ui';
import { PanelMessage } from '@/components/PanelMessage';

export default function PanelPageError({ reset }: { reset: () => void }) {
  const [waiting, start] = useTransition();
  const router = useRouter();
  return (
    <PanelMessage
      heading="No pudimos abrir esta sección"
      message="Si acababas de guardar un cambio, comprueba su estado antes de repetirlo.">
      <Button type="button" loading={waiting} icon={RefreshCw}
        onClick={() => start(() => { router.refresh(); reset(); })}>
        {waiting ? 'Cargando…' : 'Volver a cargar'}
      </Button>
      <LinkButton href="/" variant="secondary">Ir al inicio del panel</LinkButton>
    </PanelMessage>
  );
}
