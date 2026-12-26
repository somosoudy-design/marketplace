'use client';
import { BalanceStats, PayoutHistory, useBalance } from '@/components/Payouts';
import { ErrorBox, Loading, PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function SellerBalance() {
  const { store } = useStore();
  const balance = useBalance(store!.id);
  return (
    <>
      <PageHeader
        eyebrow={store!.name}
        title="Balance"
        description="Tu saldo incluye las ventas cerradas, menos comisiones, reembolsos y pagos realizados. El equipo de MAYAMI acuerda contigo el medio de pago."
      />
      {balance.isPending ? (
        <Loading />
      ) : balance.isError ? (
        <ErrorBox error={balance.error} onRetry={() => balance.refetch()} />
      ) : (
        <BalanceStats b={balance.data} />
      )}
      <PayoutHistory key={store!.id} storeId={store!.id} />
    </>
  );
}
