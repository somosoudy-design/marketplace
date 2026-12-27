'use client';
import { orderBalanceUsd, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { Pagination } from '@/components/Pagination';
import { useListQuery } from '@/lib/panel-filters';
import { useOrderFilters } from '@/lib/order-filters';
import { Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge, Card, Empty, ErrorBox, Input, Loading, PageHeader, Select, Table, Td } from '@/components/ui';
import { dateTime, money, orderPayTone } from '@/lib/format';
import { useProfiles } from '@/lib/hooks';
import { db, run } from '@/lib/kora';

type Row = {
  id: string;
  number: string;
  buyer_id: string;
  status: string;
  payment_status: string;
  total_usd: string;
  paid_usd: string;
  refunded_usd: string;
  plan_code: string;
  placed_at: string;
  is_demo: boolean;
  ship_to: { city?: string; region_code?: string };
};

export default function OrdersPage() {
  const pageSize = 100;
  const {
    filters: { query, status, pay, page },
    change,
    reset,
  } = useOrderFilters();
  const [expanded, setExpanded] = useState(() => Boolean(status || pay));
  const count = Number(!!status) + Number(!!pay);
  const term = useListQuery(query);
  const q = useQuery({
    queryKey: ['admin-orders', term, status, pay, page],
    queryFn: () => {
      let r = db('orders').select(
        'id, number, buyer_id, status, payment_status, total_usd, paid_usd, refunded_usd, plan_code, placed_at, is_demo, ship_to',
      );
      if (term) r = r.ilike('number', `%${term}%`);
      if (status === 'activos') r = r.in('status', ['placed', 'in_progress']);
      else if (status) r = r.eq('status', status);
      if (pay) r = r.eq('payment_status', pay);
      return run<Row[]>(
        r
          .order('placed_at', { ascending: false })
          .order('id')
          .range(page * pageSize, (page + 1) * pageSize),
      );
    },
  });
  const rows = (q.data ?? []).slice(0, pageSize);
  const more = (q.data?.length ?? 0) > pageSize;
  const name = useProfiles(rows.map((o) => o.buyer_id));
  return (
    <>
      <PageHeader eyebrow="Operación" title="Pedidos" />
      <div className="order-search mb-4">
        <div className="relative min-w-0">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-2"
          />
          <Input
            type="search"
            aria-label="Buscar pedido"
            placeholder="N.º de pedido"
            value={query}
            onChange={(e) => change({ query: e.target.value })}
            className="pl-10"
          />
        </div>
        <button
          className="order-filter-button"
          type="button"
          aria-controls="order-filters"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal size={17} aria-hidden /> Filtros{count ? ' · ' + count : ''}
        </button>
        <div id="order-filters" data-open={expanded}>
          <Select aria-label="Estado" value={status} onChange={(e) => change({ status: e.target.value })}>
            <option value="">Todos los estados</option>
            <option value="activos">En curso</option>
            {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select aria-label="Pago" value={pay} onChange={(e) => change({ pay: e.target.value })}>
            <option value="">Todos los pagos</option>
            {Object.entries(PAYMENT_STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </div>
        {(count > 0 || term) && (
          <div className="order-filter-summary">
            <span className="text-sm text-ink-2" role="status">
              {status === 'activos' ? 'En curso' : status && ORDER_STATUS_LABEL[status]}
              {status && pay ? ' · ' : ''}
              {pay && PAYMENT_STATUS_LABEL[pay]}
              {q.data && !q.isError && !q.isFetching && term === query.trim()
                ? (count ? ' · ' : '') +
                  (more || page > 0
                    ? 'Página ' + (page + 1)
                    : rows.length + (rows.length === 1 ? ' pedido' : ' pedidos'))
                : ''}
            </span>
            <button className="min-h-11 font-semibold text-brand" type="button" onClick={reset}>
              Limpiar filtros
            </button>
          </div>
        )}
      </div>
      <Card padded={false}>
        {q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <ErrorBox error={q.error} onRetry={() => q.refetch()} />
        ) : !q.data.length ? (
          <Empty
            title={count || term ? 'Sin coincidencias' : 'Sin pedidos'}
            body={count || term ? 'Revisa el número o limpia los filtros.' : 'Los nuevos pedidos aparecerán aquí.'}
          />
        ) : (
          <Table head={['Pedido', 'Cliente', 'Destino', 'Fecha', 'Estado', 'Pago', 'Total', 'Saldo']}>
            {rows.map((o) => {
              const due = orderBalanceUsd(o);
              return (
                <tr key={o.id} className="hover:bg-sunken/50">
                  <Td className="whitespace-nowrap">
                    <Link className="font-semibold text-brand" href={`/admin/pedidos/ver?id=${o.id}`}>
                      {o.number}
                    </Link>
                    {o.is_demo ? (
                      <Badge tone="editorial" className="ml-2">
                        Demo
                      </Badge>
                    ) : null}
                  </Td>
                  <Td>{name(o.buyer_id)}</Td>
                  <Td className="whitespace-nowrap text-ink-2">{o.ship_to?.city ?? '—'}</Td>
                  <Td className="whitespace-nowrap text-ink-2">{dateTime(o.placed_at)}</Td>
                  <Td>
                    <Badge>{ORDER_STATUS_LABEL[o.status]}</Badge>
                  </Td>
                  <Td>
                    <Badge tone={orderPayTone[o.payment_status]}>{PAYMENT_STATUS_LABEL[o.payment_status]}</Badge>
                  </Td>
                  <Td className="tabular whitespace-nowrap">{money(o.total_usd, 'USD')}</Td>
                  <Td className={`tabular whitespace-nowrap font-semibold ${due > 0 ? 'text-warning' : 'text-ink-3'}`}>
                    {money(due, 'USD')}
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
      <Pagination
        label="pedidos"
        page={page}
        more={more}
        busy={q.isFetching}
        change={(n) => {
          change({ page: n });
          document.querySelector<HTMLInputElement>('.order-search input')?.focus();
        }}
      />
    </>
  );
}
