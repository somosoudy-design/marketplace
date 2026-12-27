'use client';
import { useQueries } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { publicStoreSlug } from '@kora/core';
import { StoreChoice } from '@/components/StoreChoice';
import { AllStoreBalances } from '@/components/AllStoreBalances';
import { normalized, storeSearch } from '@/lib/store-admin';
import { BalanceStats, PayoutHistory, balanceOptions } from '@/components/Payouts';
import { SettlementDialog, type SettlementAction } from '@/components/SettlementDialog';
import { Button, Card, Empty, ErrorBox, Input, Loading, Notice, PageHeader, Table, Td } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { money } from '@/lib/format';
import { useStoresIndex } from '@/lib/hooks';
import { totalBalances } from '@/lib/settlement';

const size = 12;
export default function SettlementsPage() {
  const { userId } = useAuth();
  return userId ? <Settlements key={userId} actor={userId} /> : <Loading />;
}
function Settlements({ actor }: { actor: string }) {
  const stores = useStoresIndex();
  const sellers = stores.list.filter((s) => s.kind === 'seller');
  const [search, setSearch] = useState('');
  const [action, openDecision] = useState<SettlementAction | null>(null);
  const [historyId, filterHistory] = useState('');
  const [requested, requestTotal] = useState(false);
  const [requestedPage, goTo] = useState(0);
  const ledger = useRef<HTMLDivElement>(null);
  const pageMarker = useRef<HTMLDivElement>(null);
  const names = new Map<string, number>();
  for (const s of sellers) {
    const name = normalized(s.name);
    names.set(name, (names.get(name) ?? 0) + 1);
  }
  const display = (s: (typeof sellers)[number]) =>
    (names.get(normalized(s.name)) ?? 0) > 1 ? s.name + ' · ' + s.slug : s.name;
  const term = storeSearch(search);
  const filtered = sellers.filter((s) =>
    [s.name, s.slug, publicStoreSlug(s)].some((v) => normalized(v).includes(term)),
  );
  const pages = Math.ceil(filtered.length / size);
  const page = Math.min(requestedPage, Math.max(0, pages - 1));
  const shown = filtered.slice(page * size, (page + 1) * size);
  const large = sellers.length > size;
  const queried = stores.error ? [] : large ? shown : sellers;
  const balances = useQueries({ queries: queried.map((s) => balanceOptions(s.id, actor)) });
  const byId = new Map(queried.map((s, i) => [s.id, balances[i]]));
  const failed = balances.filter((q) => q.isError);
  const pending = stores.isPending || balances.some((q) => q.isPending || q.isFetching);
  const total =
    large || failed.length || pending ? null : totalBalances(balances.flatMap((q) => (q.data ? [q.data] : [])));
  const activeStore = historyId ? sellers.find((s) => s.id === historyId) : undefined;
  const setAction = (a: SettlementAction | null) => {
    requestTotal(false);
    openDecision(a);
  };
  const showLedger = (id: string) => {
    filterHistory(id);
    requestAnimationFrame(() => {
      ledger.current?.focus({ preventScroll: true });
      ledger.current?.scrollIntoView({ block: 'start' });
    });
  };
  const move = (n: number) => {
    goTo(n);
    requestAnimationFrame(() => {
      pageMarker.current?.focus({ preventScroll: true });
      pageMarker.current?.scrollIntoView({ block: 'start' });
    });
  };
  return (
    <>
      <PageHeader
        eyebrow="Finanzas"
        title="Liquidaciones a vendedores"
        description="Programa o registra pagos. Las transferencias se hacen fuera de MAYAMI."
        actions={
          !stores.isPending && !stores.error ? (
            <Button variant="secondary" size="sm" onClick={() => showLedger('')}>
              Ver historial de pagos
            </Button>
          ) : undefined
        }
      />
      {stores.error ? (
        <ErrorBox error={stores.error} onRetry={() => stores.refetch()} />
      ) : stores.isPending ? (
        <Loading />
      ) : !sellers.length ? (
        <Empty title="No hay tiendas de vendedores" />
      ) : (
        <>
          {large ? (
            requested && !action ? (
              <AllStoreBalances
                key={sellers.map((s) => s.id).join(',')}
                ids={sellers.map((s) => s.id)}
                actor={actor}
                close={() => requestTotal(false)}
              />
            ) : (
              <div className="balance-request">
                <div className="min-w-0">
                  <strong className="text-sm">Saldo de {sellers.length} tiendas</strong>
                  <p className="text-sm text-ink-2">El total incluye todas las tiendas, aunque filtres la lista.</p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => requestTotal(true)}>
                  Calcular total
                </Button>
              </div>
            )
          ) : failed.length ? (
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
          <div ref={pageMarker} tabIndex={-1} className="scroll-mt-20" role="region" aria-label="Saldos de tiendas">
            <Card
              title="Saldo por tienda"
              padded={false}
              actions={
                sellers.length > 1 ? (
                  <Input
                    type="search"
                    aria-label="Buscar tienda"
                    autoComplete="off"
                    placeholder="Nombre o enlace"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      goTo(0);
                    }}
                    className="max-w-full sm:max-w-[235px]"
                  />
                ) : undefined
              }
            >
              {large && !!filtered.length && (
                <div className="balance-pages">
                  <p role="status">
                    {filtered.length === 1
                      ? '1 tienda'
                      : pages === 1
                        ? filtered.length + ' tiendas'
                        : `${page * size + 1}–${page * size + shown.length} de ${filtered.length} tiendas`}
                  </p>
                  {term && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSearch('');
                        goTo(0);
                      }}
                    >
                      Quitar búsqueda
                    </Button>
                  )}
                </div>
              )}
              {!filtered.length ? (
                <div className="text-center pb-5">
                  <Empty title="No hay tiendas con ese nombre o enlace" />
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch('');
                      goTo(0);
                    }}
                  >
                    Ver todas las tiendas
                  </Button>
                </div>
              ) : (
                <Table
                  className="settlement-balances"
                  head={['Tienda', 'Por programar', 'Saldo', 'Programado', 'Detalle', '']}
                >
                  {shown.map((s) => {
                    const q = byId.get(s.id);
                    const b = q?.isSuccess && !q.isFetching ? q.data : undefined;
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
                              <summary
                                aria-label={'Desglose de ' + display(s)}
                                className="flex min-h-[44px] cursor-pointer items-center font-semibold text-brand underline underline-offset-4"
                              >
                                Desglose
                              </summary>
                              <p>En curso {money(b.pending_usd, 'USD')}</p>
                              <p>Pagado {money(b.paid_out_usd, 'USD')}</p>
                              <p>Comisiones {money(b.commissions_usd, 'USD')}</p>
                              <Button
                                variant="ghost"
                                className="text-brand! px-0!"
                                size="sm"
                                onClick={() => showLedger(s.id)}
                              >
                                Ver pagos<span className="sr-only"> de {display(s)}</span>
                              </Button>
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
                                  Ajustar<span className="sr-only"> saldo de {display(s)}</span>
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={b.free_usd <= 0}
                                  onClick={() => setAction({ ...store, kind: 'schedule', balance: b })}
                                >
                                  Programar<span className="sr-only"> pago a {display(s)}</span>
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
              {pages > 1 && (
                <nav className="balance-pages" aria-label="Páginas de saldos">
                  <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => move(page - 1)}>
                    Anterior
                  </Button>
                  <span role="status">
                    {page + 1} de {pages}
                  </span>
                  <Button size="sm" variant="secondary" disabled={page + 1 === pages} onClick={() => move(page + 1)}>
                    Siguiente
                  </Button>
                </nav>
              )}
            </Card>
          </div>
        </>
      )}
      {!stores.isPending && !stores.error && (
        <div ref={ledger} tabIndex={-1} className="scroll-mt-20" role="region" aria-label="Historial de pagos">
          {historyId && !activeStore ? (
            <Notice title="La tienda ya no está en la lista" tone="warning">
              <Button variant="secondary" onClick={() => filterHistory('')}>
                Ver todos los pagos
              </Button>
            </Notice>
          ) : (
            <PayoutHistory
              key={historyId || 'all'}
              storeId={historyId || undefined}
              selector={
                sellers.length > 1 ? (
                  <div className="min-w-0 max-w-full sm:w-[244px]">
                    <StoreChoice
                      title="Tienda del historial"
                      value={historyId}
                      list={sellers}
                      onChange={filterHistory}
                      optional="Todas las tiendas"
                    />
                  </div>
                ) : undefined
              }
              storeName={(id) => {
                const s = sellers.find((s) => s.id === id);
                return s ? display(s) : stores.name(id);
              }}
              actions={(p) => {
                if (p.status !== 'draft') return null;
                const seller = sellers.find((s) => s.id === p.store_id);
                if (!seller) return <span className="text-sm text-ink-2">Verifica la tienda</span>;
                const details = { storeId: seller.id, name: seller.name, slug: seller.slug, payout: p };
                return (
                  <div className="settlement-actions">
                    <Button size="sm" variant="ghost" onClick={() => setAction({ ...details, kind: 'cancel' })}>
                      Anular<span className="sr-only"> liquidación de {display(seller)}</span>
                    </Button>
                    <Button size="sm" onClick={() => setAction({ ...details, kind: 'paid' })}>
                      Registrar pago<span className="sr-only"> a {display(seller)}</span>
                    </Button>
                  </div>
                );
              }}
            />
          )}
        </div>
      )}
      {action && (
        <SettlementDialog key={action.storeId + action.kind} action={action} onClose={() => setAction(null)} />
      )}
    </>
  );
}
