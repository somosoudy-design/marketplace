'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pagination } from '@/components/Pagination';
import { Card, Loading, ErrorBox, Table, Td } from '@/components/ui';
import { db, run } from '@/lib/kora';
import { dateTime, money } from '@/lib/format';

type Entry = {
  id: number;
  account: string;
  amount_usd: string;
  event: string;
  memo: string | null;
  created_at: string;
};
const names: Record<string, string> = {
  buyer_receivable: 'Por cobrar al cliente',
  deferred_revenue: 'Ingreso diferido',
  cash_clearing: 'Fondos en tránsito',
  fee_revenue: 'Ingresos por cargos',
  sales_revenue: 'Ingresos por ventas',
  commission_revenue: 'Ingresos por comisión',
  seller_payable: 'Por pagar a la tienda',
  buyer_refund_payable: 'Por devolver al cliente',
  adjustments: 'Ajustes',
};
const events: Record<string, string> = {
  adjustment: 'Ajuste',
  fulfillment_cancelled: 'Entrega cancelada',
  fulfillment_settled: 'Entrega liquidada',
  order_placed: 'Pedido creado',
  payment_confirmed: 'Pago confirmado',
  payout: 'Pago a la tienda',
  refund_paid: 'Devolución entregada',
  refund: 'Reembolso',
  refund_refund_due: 'Devolución pendiente',
  cancel_refund_due: 'Devolución por cancelación',
};
export function Ledger({ id }: { id: string }) {
  const [page, set] = useState(0);
  const size = 60;
  const ledger = useQuery({
    queryKey: ['admin-order-ledger', id, page],
    queryFn: () =>
      run<Entry[]>(
        db('ledger_entries')
          .select('id,account,amount_usd,event,memo,created_at')
          .eq('order_id', id)
          .order('id', { ascending: false })
          .range(page * size, (page + 1) * size),
      ),
  });
  return (
    <Card id="movimientos" title="Movimientos contables" padded={false}>
      {ledger.isPending ? (
        <Loading rows={3} />
      ) : ledger.isError ? (
        <ErrorBox error={ledger.error} onRetry={() => ledger.refetch()} />
      ) : ledger.data.length ? (
        <Table head={['Fecha', 'Evento', 'Cuenta', 'Monto', 'Nota']}>
          {ledger.data.slice(0, size).map((l) => (
            <tr key={l.id}>
              <Td className="whitespace-nowrap text-ink-2">{dateTime(l.created_at)}</Td>
              <Td>
                <span title={l.event}>{events[l.event] ?? l.event}</span>
              </Td>
              <Td>
                <span title={l.account}>{names[l.account] ?? l.account}</span>
              </Td>
              <Td className={'tabular whitespace-nowrap ' + (Number(l.amount_usd) < 0 ? 'text-danger' : '')}>
                {money(l.amount_usd, 'USD')}
              </Td>
              <Td className="text-ink-2 [overflow-wrap:anywhere]">{l.memo || '—'}</Td>
            </tr>
          ))}
        </Table>
      ) : (
        <p className="p-5 text-sm text-ink-3">
          {page
            ? 'No hay más movimientos.'
            : 'Sin movimientos todavía. Se registran al confirmar pagos, reembolsos y liquidaciones.'}
        </p>
      )}
      <Pagination
        label="movimientos"
        page={page}
        more={(ledger.data?.length ?? 0) > size}
        change={(n) => {
          set(n);
          document.getElementById('movimientos')?.scrollIntoView();
        }}
        busy={ledger.isFetching}
      />
    </Card>
  );
}
