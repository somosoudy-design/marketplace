'use client';
import { ClaimsBoard } from '@/components/Claims';
import { PageHeader } from '@/components/ui';
import { useStoresIndex } from '@/lib/hooks';

export default function AdminClaims() {
  const stores = useStoresIndex();
  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Reclamos"
        description="Atiende primero los casos escalados. La tienda responde al resto."
      />
      <ClaimsBoard role="admin" storeName={stores.name} />
    </>
  );
}
