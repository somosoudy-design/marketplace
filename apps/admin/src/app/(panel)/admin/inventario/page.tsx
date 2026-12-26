'use client';
import { useState } from 'react';
import { useLeaveForm } from '@/components/DraftBoundary';
import { StockTable } from '@/components/StockTable';
import { PageHeader, Select } from '@/components/ui';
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
          <Select
            aria-label="Tienda"
            value={storeId}
            onChange={(e) => {
              const next = e.target.value;
              leave(() => setStoreId(next));
            }}
            className="w-auto max-w-full"
          >
            <option value="">Todas las tiendas</option>
            {stores.list.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        }
      />
      <StockTable key={storeId} admin storeId={storeId || undefined} />
    </>
  );
}
