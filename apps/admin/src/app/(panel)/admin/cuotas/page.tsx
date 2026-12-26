'use client';
import { D, obligationBalanceUsd, OBLIGATION_KIND_LABEL, OBLIGATION_STATUS_LABEL } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { usePanelTab, useListQuery } from '@/lib/panel-filters';
import { useOrderDay } from '@/lib/use-order-day';
import { Pagination } from '@/components/Pagination';
import { Input, Badge, Card, Empty, ErrorBox, Loading, PageHeader, Stat, Table, Tabs, Td } from '@/components/ui';
import { date, money } from '@/lib/format';
import { useProfiles } from '@/lib/hooks';
import { db, run } from '@/lib/kora';

type Row = {
  id: string;
  order_id: string;
  seq: number;
  kind: string;
  amount_usd: string;
  paid_usd: string;
  waived_usd: string;
  due_date: string;
  status: string;
  orders: { number: string; buyer_id: string; plan_code: string; status: string } | null;
};

export default function InstallmentsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Installments />
    </Suspense>
  );
}
function Installments() {
  const [tab, setTab] = usePanelTab(['overdue', 'upcoming', 'paid'] as const);
  const today = useOrderDay();
  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Cuotas y anticipos"
        description="El saldo descuenta los abonos y las devoluciones. La conversión a bolívares se calcula al pagar."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'overdue', label: 'Vencidas' },
          { value: 'upcoming', label: 'Por vencer' },
          { value: 'paid', label: 'Pagadas' },
        ]}
      />
      <InstallmentList key={tab + today} tab={tab} today={today} />
    </>
  );
}

function InstallmentList({ tab, today }: { tab: string; today: string }) {
  const [query, setQuery] = useState('');
  const term = useListQuery(query);
  const [page, setPage] = useState(0);
  const size = 80;
  const q = useQuery({
    queryKey: ['payment-obligations', tab, today, term, page],
    queryFn: () => {
      let r = db('payment_obligations')
        .select(
          'id,order_id,seq,kind,amount_usd,paid_usd,waived_usd,due_date,status,orders!inner(number,buyer_id,status)',
        )
        .neq('orders.status', 'cancelled');
      if (term) r = r.ilike('orders.number', '%' + term + '%');
      if (tab === 'overdue') r = r.in('status', ['pending', 'partially_paid']).lt('due_date', today).order('due_date');
      else if (tab === 'upcoming')
        r = r.in('status', ['pending', 'partially_paid']).gte('due_date', today).order('due_date');
      else r = r.eq('status', 'paid').order('updated_at', { ascending: false });
      return run<Row[]>(r.order('id').range(page * size, (page + 1) * size));
    },
  });
  const rows = (q.data ?? []).slice(0, size);
  const more = (q.data?.length ?? 0) > size;
  const name = useProfiles(rows.map((o) => o.orders?.buyer_id));
  const waiting = term !== query.trim();
  const amount = rows.reduce((v, o) => v.plus(tab === 'paid' ? o.paid_usd : obligationBalanceUsd(o)), D(0));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Input
          type="search"
          className="max-w-sm"
          id="cuota-search"
          autoComplete="off"
          aria-label="Buscar cuotas por pedido"
          placeholder="N.º de pedido"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
        />
        {tab !== 'paid' && <span className="text-[13px] text-ink-2">Corte del {date(today)} (UTC)</span>}
      </div>
      {q.isSuccess && !waiting && rows.length > 0 && (
        <div className="mb-4 grid max-w-xl grid-cols-2 gap-3">
          <Stat label="Cuotas visibles" value={rows.length} />
          <Stat
            label={tab === 'paid' ? 'Pagado en esta página' : 'Saldo de esta página'}
            value={money(amount.toNumber(), 'USD')}
            tone={tab === 'overdue' && amount.gt(0) ? 'danger' : 'default'}
          />
        </div>
      )}
      <Card padded={false}>
        {q.isPending || waiting ? (
          <Loading />
        ) : q.isError ? (
          <ErrorBox error={q.error} onRetry={() => q.refetch()} />
        ) : !rows.length ? (
          <Empty
            title={
              page
                ? 'No hay más cuotas'
                : term
                  ? 'No hay cuotas para ese pedido'
                  : tab === 'overdue'
                    ? 'No hay cuotas vencidas'
                    : 'Sin cuotas'
            }
            body={term ? 'Prueba con otro número o revisa las demás pestañas.' : undefined}
          />
        ) : (
          <Table head={['Pedido', 'Cliente', 'Cuota', 'Vence', 'Inicial', 'Pagado', 'Saldo', 'Estado']}>
            {rows.map((o) => (
              <tr key={o.id}>
                <Td>
                  <Link className="font-semibold text-brand" href={'/admin/pedidos/ver?id=' + o.order_id + '#saldo'}>
                    {o.orders?.number}
                  </Link>
                </Td>
                <Td>{name(o.orders?.buyer_id)}</Td>
                <Td>
                  {o.kind === 'full' ? 'Pago único' : OBLIGATION_KIND_LABEL[o.kind]}
                  {o.kind === 'installment' ? ' ' + o.seq : ''}
                </Td>
                <Td className={'whitespace-nowrap ' + (tab === 'overdue' ? 'font-semibold text-danger' : '')}>
                  {date(o.due_date)}
                </Td>
                <Td className="tabular">
                  {money(o.amount_usd, 'USD')}
                  {Number(o.waived_usd) > 0 && (
                    <span className="block text-xs text-ink-2">Descontado {money(o.waived_usd, 'USD')}</span>
                  )}
                </Td>
                <Td className="tabular text-ink-2">{money(o.paid_usd, 'USD')}</Td>
                <Td className="tabular font-bold">{money(obligationBalanceUsd(o), 'USD')}</Td>
                <Td>
                  <Badge tone={o.status === 'paid' ? 'success' : tab === 'overdue' ? 'danger' : 'warning'}>
                    {OBLIGATION_STATUS_LABEL[o.status]}
                  </Badge>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Pagination
        page={page}
        more={more}
        busy={q.isFetching || waiting}
        label="cuotas"
        change={(n) => {
          setPage(n);
          document.getElementById('cuota-search')?.focus();
        }}
      />
    </>
  );
}
