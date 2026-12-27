'use client';
import { D, matchesDelivery, variantDisplayTitle } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { Pagination } from '@/components/Pagination';
import { usePanelTab, clearLandingFilter } from '@/lib/panel-filters';
import { inQueue } from '@/lib/overview';
import { Suspense, useState } from 'react';
import { FulfillmentCard, type FulfillmentRow } from '@/components/Fulfillment';
import {
  Badge,
  Button,
  Card,
  Input,
  Empty,
  ErrorBox,
  Loading,
  PageHeader,
  Select,
  Tabs,
  Thumb,
  type Tone,
} from '@/components/ui';
import { ago, money } from '@/lib/format';
import { catalogImage, rpc } from '@/lib/kora';
import { useStore } from '@/lib/store';

type Line = {
  id: string;
  title: string;
  variant_title: string | null;
  image_path: string | null;
  quantity: number;
  refunded_qty: number;
  unit_price_usd: number;
  line_total_usd: number;
  commission_usd: number;
};
type SellerFulfillment = FulfillmentRow & {
  order_number: string;
  placed_at: string;
  order_status: string;
  payment_level: 'full' | 'down_payment' | 'none';
  items: Line[];
};

const PAYMENT: Record<SellerFulfillment['payment_level'], { label: string; tone: Tone }> = {
  full: { label: 'Pago confirmado', tone: 'success' },
  down_payment: { label: 'Anticipo confirmado', tone: 'info' },
  none: { label: 'Esperando pago', tone: 'warning' },
};

export default function SellerOrders() {
  const { store } = useStore();
  return (
    <Suspense fallback={<Loading />}>
      <SellerList key={store!.id} id={store!.id} name={store!.name} />
    </Suspense>
  );
}
function SellerList({ id, name }: { id: string; name: string }) {
  const [scope, setScope] = usePanelTab(['open', 'done'] as const);
  return (
    <>
      <PageHeader eyebrow={name} title="Pedidos y envíos" description="Prepara cada entrega al confirmar el pago." />
      <Tabs
        value={scope}
        onChange={(v) => {
          if (v !== scope) {
            clearLandingFilter('etapa');
            setScope(v);
          }
        }}
        items={[
          { value: 'open', label: 'En curso' },
          { value: 'done', label: 'Cerrados' },
        ]}
      />
      <DeliveryList key={scope} storeId={id} scope={scope} />
    </>
  );
}
function DeliveryList({ storeId, scope }: { storeId: string; scope: 'open' | 'done' }) {
  const [search, setSearch] = useState('');
  const [selection, selectQueue] = usePanelTab(['', 'prepare', 'transit'] as const, 'etapa');
  const queue = scope === 'open' ? selection : '';
  const [page, setPage] = useState(0);
  const size = 12;
  const q = useQuery({
    queryKey: ['seller-fulfillments', storeId, scope],
    queryFn: () => rpc<SellerFulfillment[]>('seller_fulfillments', { p_store_id: storeId, p_scope: scope }),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const rows = q.data.filter((f) => f.store_id === storeId);
  const matches = rows.filter((f) => inQueue(f.status, queue) && matchesDelivery(f, search));
  const selected = Math.min(page, Math.max(0, Math.ceil(matches.length / size) - 1));
  const list = matches.slice(selected * size, (selected + 1) * size);
  return (
    <>
      {scope === 'open' && (!!rows.length || queue) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Select
            className="max-w-full sm:max-w-[260px]"
            aria-label="Etapa de entrega"
            value={queue}
            onChange={(e) => {
              selectQueue(e.target.value as typeof queue);
              setPage(0);
            }}
          >
            <option value="">Todas las etapas</option>
            <option value="prepare">Por preparar</option>
            <option value="transit">En camino</option>
          </Select>
          {queue && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                selectQueue('');
                setPage(0);
              }}
            >
              Ver todas las etapas
            </Button>
          )}
        </div>
      )}
      {rows.length > 0 && (
        <div className="mb-4 flex min-w-0 items-center gap-2">
          <Input
            id="delivery-filter"
            type="search"
            autoComplete="off"
            className="min-w-0 flex-1"
            aria-label="Buscar pedido, producto, variante o guía"
            placeholder="Pedido, producto o guía"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          {!queue && (
            <span role="status" className="max-sm:sr-only text-sm text-ink-2">
              {search.trim() ? matches.length + ' de ' : ''}
              {rows.length} {rows.length === 1 ? 'entrega' : 'entregas'}
            </span>
          )}
          <Button
            size="sm"
            title="Actualizar entregas"
            aria-label="Actualizar entregas"
            icon={RefreshCw}
            className="max-sm:w-11 max-sm:!px-0"
            variant="secondary"
            loading={q.isFetching}
            onClick={() => q.refetch()}
          >
            <span className="hidden sm:inline">Actualizar</span>
          </Button>
        </div>
      )}
      {scope === 'open' && queue && (
        <p role="status" className="mb-4 text-[13px] text-ink-2">
          {matches.length} {matches.length === 1 ? 'entrega' : 'entregas'}{' '}
          {queue === 'prepare' ? 'por preparar' : 'en camino'}
          {search.trim() ? ' con esta búsqueda' : ''}
        </p>
      )}
      {(scope === 'done' || rows.length === 200) && (
        <p className="mb-4 text-sm text-ink-2">
          {scope === 'done' ? 'Entregas completadas o canceladas de los últimos 180 días. ' : ''}
          {rows.length === 200 ? 'La consulta y la búsqueda incluyen las 200 entregas más recientes.' : ''}
        </p>
      )}
      {!list.length ? (
        <Card>
          <Empty
            title={
              search.trim()
                ? 'Sin coincidencias'
                : queue
                  ? 'Sin entregas en esta etapa'
                  : scope === 'open'
                    ? 'No hay entregas pendientes'
                    : 'Sin entregas cerradas'
            }
            body={
              search.trim()
                ? 'Prueba con otra palabra o revisa la otra pestaña.'
                : queue
                  ? 'Consulta las demás etapas para ver otras entregas.'
                  : scope === 'open'
                    ? 'Cuando un cliente compre en tu tienda, la entrega aparecerá aquí.'
                    : undefined
            }
            action={
              search.trim() ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setPage(0);
                  }}
                >
                  Limpiar búsqueda
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="flex min-w-0 flex-col gap-4">
          {list.map((f) => {
            const pay = PAYMENT[f.payment_level];
            const cancelled = f.order_status === 'cancelled' || f.status === 'cancelled';
            return (
              <Card
                key={f.id}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    Pedido {f.order_number}
                    {cancelled ? <Badge>Cancelado</Badge> : pay ? <Badge tone={pay.tone}>{pay.label}</Badge> : null}
                  </span>
                }
                actions={<span className="text-[13px] text-ink-2">{ago(f.placed_at)}</span>}
              >
                <ul className="mb-3 divide-y divide-line">
                  {f.items.map((i) => {
                    const remaining = i.quantity - i.refunded_qty;
                    return (
                      <li key={i.id} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-2">
                        <Thumb src={catalogImage(i.image_path)} alt={i.title} size={38} />
                        <div className="min-w-0 flex-[1_1_128px] [overflow-wrap:anywhere]">
                          <p className="text-sm font-semibold">{i.title}</p>
                          <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[13px] text-ink-2">
                            {variantDisplayTitle(i.variant_title) && (
                              <span>{variantDisplayTitle(i.variant_title)}</span>
                            )}
                            <span className="tabular">
                              {i.quantity === 1 ? '1 unidad' : i.quantity + ' × ' + money(i.unit_price_usd, 'USD')}
                            </span>
                          </p>
                          {i.refunded_qty > 0 && (
                            <p className="mt-1 text-[13px] font-semibold text-ink-2">
                              {cancelled ? 'Anuladas' : 'Reembolsadas'} · {i.refunded_qty} de {i.quantity}
                            </p>
                          )}
                        </div>
                        <div className="tabular ml-auto flex flex-wrap items-center justify-end gap-x-2 text-right text-sm font-semibold sm:flex-col sm:items-end">
                          {i.refunded_qty > 0 ? (
                            <>
                              <s className="block text-xs font-normal text-ink-2">{money(i.line_total_usd, 'USD')}</s>
                              {money(D(i.unit_price_usd).times(remaining).toNumber(), 'USD')}
                            </>
                          ) : (
                            money(i.line_total_usd, 'USD')
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <FulfillmentCard
                  f={f}
                  role="seller"
                  orderNumber={f.order_number}
                  paymentLevel={f.payment_level}
                  items={f.items}
                  closed={cancelled || scope === 'done'}
                />
              </Card>
            );
          })}
        </div>
      )}
      <Pagination
        page={selected}
        label="entregas"
        more={(selected + 1) * size < matches.length}
        change={(n) => {
          setPage(n);
          document.getElementById('delivery-filter')?.focus();
        }}
      />
    </>
  );
}
