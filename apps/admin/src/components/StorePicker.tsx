'use client';
import { useStore } from '@/lib/store';
import { StoreChoice } from '@/components/StoreChoice';

import { useLeaveForm } from './DraftBoundary';

export function StorePicker() {
  const { store, stores, setStoreId } = useStore();
  const leave = useLeaveForm();
  if (stores.length <= 1)
    return store ? (
      <p className="break-words px-2 text-[14px] font-bold text-ink [overflow-wrap:anywhere]">{store.name}</p>
    ) : null;
  return (
    <StoreChoice
      list={stores}
      value={store?.id ?? ''}
      onChange={(next) => {
        if (next !== store?.id) leave(() => setStoreId(next));
      }}
    />
  );
}
