'use client';
import { useState } from 'react';
import { useLeaveForm } from '@/components/DraftBoundary';
import { StockTable } from '@/components/StockTable';
import { StoreChoice } from '@/components/StoreChoice';
import { PageHeader, ErrorBox } from '@/components/ui';
import { useStoresIndex } from '@/lib/hooks';

export default function InventoryPage() {
  const stores = useStoresIndex();
  const leave = useLeaveForm();
  const [storeId, setStoreId] = useState('');
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Inventario"
        description="Revisa las existencias por variante. Elige 0 si está agotada."
        actions={
          <StoreChoice
            list={stores.list}
            value={storeId}
            optional="Todas las tiendas"
            onChange={(next) => leave(() => setStoreId(next))}
            className="max-w-full sm:max-w-xs"
          />
        }
      />
      {stores.error ? <ErrorBox error={stores.error} onRetry={() => stores.refetch()} /> : null}
      <StockTable key={storeId} admin storeId={storeId || undefined} />
    </>
  );
}
