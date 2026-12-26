'use client';
import { ClaimsBoard } from '@/components/Claims';
import { PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function SellerClaims() {
  const { store } = useStore();
  return (
    <>
      <PageHeader
        eyebrow={store!.name}
        title="Reclamos"
        description="Responde a tus clientes. MAYAMI revisa los casos escalados."
      />
      <ClaimsBoard role="seller" storeId={store!.id} />
    </>
  );
}
