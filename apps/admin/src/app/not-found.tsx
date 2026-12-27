import { ArrowRight, ShoppingBag } from 'lucide-react';
import { PanelMessage } from '@/components/PanelMessage';
import { LinkButton } from '@/components/ui';

export default function MissingPage() {
  return (
    <PanelMessage
      heading="Esta página no existe"
      message="Revisa el enlace o vuelve al inicio para encontrar la sección que buscas.">
      <LinkButton href="/">Ir al inicio del panel <ArrowRight size={18} aria-hidden="true" /></LinkButton>
      <a href="https://mayami.app/" className="panel-message-link">
        <ShoppingBag size={18} aria-hidden="true" /> Ir a la tienda
      </a>
    </PanelMessage>
  );
}
