'use client';
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { BalanceStats, PayoutHistory, balanceOptions } from '@/components/Payouts';
import { SettlementDialog, type SettlementAction } from '@/components/SettlementDialog';
import { Button, Card, Empty, ErrorBox, Input, Loading, Notice, PageHeader, Table, Td } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { money } from '@/lib/format';
import { useStoresIndex } from '@/lib/hooks';
import { totalBalances } from '@/lib/settlement';

const clean = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export default function SettlementsPage() {
  const stores = useStoresIndex();
  const { userId } = useAuth();
  const sellers = stores.list.filter((s) => s.kind === 'seller');
  const balances = useQueries({ queries: sellers.map((s) => balanceOptions(s.id, userId)) });
  const [search, setSearch] = useState('');
  const [action, setAction] = useState<SettlementAction | null>(null);
  const filtered = sellers
    .map((s, i) => ({ s, b: balances[i] }))
    .filter(({ s }) => clean(s.name + ' ' + s.slug).includes(clean(search)));
  const failed = balances.filter((q) => q.isError);
  const pending = stores.isPending || balances.some((q) => q.isPending);
  const total = failed.length || pending ? null : totalBalances(balances.flatMap((q) => (q.data ? [q.data] : [])));
  return (
    <>
      <PageHeader
        eyebrow="Finanzas"
        title="Liquidaciones a vendedores"
        description="Programa o registra pagos. Las transferencias se hacen fuera de MAYAMI."
      />
      {stores.error ? (
        <ErrorBox error={stores.error} onRetry={() => stores.refetch()} />
      ) : stores.isPending ? (
        <Loading />
      ) : !sellers.length ? (
        <Empty title="No hay tiendas de vendedores" />
      ) : (
        <>
          {failed.length ? (
            <div className="mb-5">
              <Notice tone="warning" title="Saldo total sin confirmar">
                Faltan datos de una o más tiendas.{' '}
                <Button size="sm" variant="secondary" onClick={() => failed.forEach((q) => void q.refetch())}>
                  Reintentar
                </Button>
              </Notice>
            </div>
          ) : pending ? (
            <Loading />
          ) : total ? (
            <BalanceStats b={total} all />
          ) : (
            <Notice tone="warning">No se pudo calcular el total de las tiendas.</Notice>
          )}
          <Card
            title="Saldo por tienda"
            padded={false}
            actions={
              sellers.length > 1 ? (
                <Input
                  type="search"
                  aria-label="Buscar tienda"
                  autoComplete="off"
                  placeholder="Buscar tienda"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="max-w-full sm:max-w-[235px]"
                />
              ) : undefined
            }
          >
            {!filtered.length ? (
              <Empty title="No hay tiendas con ese nombre" />
            ) : (
              <Table
                className="settlement-balances"
                head={['Tienda', 'Por programar', 'Saldo', 'Programado', 'Detalle', '']}
              >
                {filtered.map(({ s, b: q }) => {
                  const b = q?.isSuccess ? q.data : undefined;
                  const store = { storeId: s.id, name: s.name, slug: s.slug };
                  return (
                    <tr key={s.id}>
                      <Td className="font-semibold">
                        {s.name}
                        <small className="block font-medium text-ink-2">{s.slug}</small>
                      </Td>
                      <Td className="tabular font-semibold text-brand">{money(b?.free_usd, 'USD')}</Td>
                      <Td className="tabular">{money(b?.available_usd, 'USD')}</Td>
                      <Td className="tabular">{money(b?.scheduled_usd, 'USD')}</Td>
                      <Td className="text-ink-2">
                        {b ? (
                          <details className="text-[13px]">
                            <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold text-brand underline underline-offset-4">
                              Desglose
                            </summary>
                            <p>En curso {money(b.pending_usd, 'USD')}</p>
                            <p>Pagado {money(b.paid_out_usd, 'USD')}</p>
                            <p>Comisiones {money(b.commissions_usd, 'USD')}</p>
                          </details>
                        ) : q?.isError ? (
                          'Faltan datos'
                        ) : (
                          'Cargando…'
                        )}
                      </Td>
                      <Td>
                        <div className="settlement-actions">
                          {q?.isError ? (
                            <Button size="sm" onClick={() => q.refetch()}>
                              Reintentar
                            </Button>
                          ) : b ? (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setAction({ ...store, kind: 'adjust', balance: b })}
                              >
                                Ajustar<span className="sr-only"> saldo de {s.name}</span>
                              </Button>
                              <Button
                                size="sm"
                                disabled={b.free_usd <= 0}
                                onClick={() => setAction({ ...store, kind: 'schedule', balance: b })}
                              >
                                Programar<span className="sr-only"> pago a {s.name}</span>
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Card>
        </>
      )}
      {!stores.isPending && !stores.error && (
        <PayoutHistory
          storeName={stores.name}
          actions={(p) => {
            if (p.status !== 'draft') return null;
            const seller = sellers.find((s) => s.id === p.store_id);
            if (!seller) return <span className="text-sm text-ink-2">Verifica la tienda</span>;
            const details = { storeId: seller.id, name: seller.name, slug: seller.slug, payout: p };
            return (
              <div className="settlement-actions">
                <Button size="sm" variant="ghost" onClick={() => setAction({ ...details, kind: 'cancel' })}>
                  Anular<span className="sr-only"> liquidación de {seller.name}</span>
                </Button>
                <Button size="sm" onClick={() => setAction({ ...details, kind: 'paid' })}>
                  Registrar pago<span className="sr-only"> a {seller.name}</span>
                </Button>
              </div>
            );
          }}
        />
      )}
      {action && (
        <SettlementDialog key={action.storeId + action.kind} action={action} onClose={() => setAction(null)} />
      )}
    </>
  );
}
