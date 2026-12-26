'use client';
import { PAYOUT_STATUS_LABEL } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { Badge, Button, Card, Empty, ErrorBox, Loading, Select, Table, Td } from './ui';
import { dateTime, money } from '@/lib/format';
import { useAuth } from '@/lib/auth';
import { db, kora, run } from '@/lib/kora';
import { readBalance, type Balance } from '@/lib/settlement';
import './payouts.css';

export type Payout = {
  id: string;
  store_id: string;
  amount_usd: string | number;
  status: string;
  method: string | null;
  reference: string | null;
  notes: string | null;
  created_at: string;
  paid_at: string | null;
};
export const payoutFields = 'id,store_id,amount_usd,status,method,reference,notes,created_at,paid_at';
export const payoutMethods: Record<string, string> = {
  transferencia_ves: 'Transferencia (Bs.)',
  pago_movil: 'Pago móvil',
  zelle: 'Zelle',
  usdt: 'USDT',
  efectivo: 'Efectivo',
};
export function balanceOptions(storeId: string, actor?: string | null) {
  return {
    queryKey: ['balance', storeId, actor],
    queryFn: async () => readBalance(await kora().api.seller.balance(storeId)),
    enabled: !!storeId && !!actor,
  };
}
export function useBalance(storeId: string) {
  const { userId } = useAuth();
  return useQuery(balanceOptions(storeId, userId));
}

export function BalanceStats({ b, all = false }: { b: Balance; all?: boolean }) {
  return (
    <section
      aria-label="Resumen del saldo"
      className="settlement-stats mb-5 rounded-[20px] border border-line bg-surface"
    >
      <dl>
        <div className="settlement-free">
          <dt>Por programar</dt>
          <dd>{money(b.free_usd, 'USD')}</dd>
          <dd>
            {all
              ? 'Suma disponible por tienda, descontando lo programado.'
              : 'Lo que queda del saldo después de reservar los pagos programados.'}
          </dd>
        </div>
        <div>
          <dt>Saldo contable</dt>
          <dd>{money(b.available_usd, 'USD')}</dd>
        </div>
        <div>
          <dt>Programado</dt>
          <dd>{money(b.scheduled_usd, 'USD')}</dd>
        </div>
        <div>
          <dt>Ventas en curso</dt>
          <dd>{money(b.pending_usd, 'USD')}</dd>
        </div>
        <div>
          <dt>Pagado</dt>
          <dd>{money(b.paid_out_usd, 'USD')}</dd>
        </div>
        <div>
          <dt>Comisiones</dt>
          <dd>{money(b.commissions_usd, 'USD')}</dd>
        </div>
      </dl>
    </section>
  );
}

type HistoryProps = {
  storeId?: string;
  storeName?: (id: string) => string;
  actions?: (p: Payout) => ReactNode;
};
const pageSize = 50;
export function PayoutHistory({ storeId, storeName, actions }: HistoryProps) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const select = useRef<HTMLSelectElement>(null);
  const { userId } = useAuth();
  const payouts = useQuery({
    queryKey: ['payouts', storeId ?? 'all', userId, status, page],
    enabled: !!userId && !!(storeName || storeId),
    queryFn: () => {
      let q = db('payouts').select(payoutFields).order('created_at', { ascending: false }).order('id');
      if (storeId) q = q.eq('store_id', storeId);
      if (status) q = q.eq('status', status);
      return run<Payout[]>(q.range(page * pageSize, (page + 1) * pageSize));
    },
  });
  const rows = (payouts.data ?? []).slice(0, pageSize);
  const more = (payouts.data?.length ?? 0) > pageSize;
  function move(n: number) {
    setPage(n);
    select.current?.focus();
  }
  return (
    <Card
      title={storeName ? 'Pagos a vendedores' : 'Liquidaciones'}
      padded={false}
      className="mt-5"
      actions={
        <Select
          aria-label="Estado de la liquidación"
          className="max-w-full sm:max-w-[205px]"
          ref={select}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
        >
          <option value="">Todas</option>
          <option value="draft">Programadas</option>
          <option value="paid">Pagadas</option>
          <option value="cancelled">Anuladas</option>
        </Select>
      }
    >
      {payouts.isPending ? (
        <Loading />
      ) : payouts.isError ? (
        <ErrorBox error={payouts.error} onRetry={() => payouts.refetch()} />
      ) : !rows.length ? (
        <Empty
          title={
            page
              ? 'No hay más liquidaciones'
              : status
                ? 'No hay liquidaciones con este estado'
                : 'Aún no hay liquidaciones'
          }
          body={status ? 'Prueba con otro estado.' : undefined}
        />
      ) : (
        <Table
          className="settlement-history"
          head={[...(storeName ? ['Tienda'] : []), 'Creada', 'Monto', 'Estado', 'Detalle', ...(actions ? [''] : [])]}
        >
          {rows.map((p) => (
            <tr key={p.id}>
              {storeName ? <Td className="font-semibold">{storeName(p.store_id)}</Td> : null}
              <Td className="text-ink-2">{dateTime(p.created_at)}</Td>
              <Td className="tabular font-semibold whitespace-nowrap">{money(p.amount_usd, 'USD')}</Td>
              <Td>
                <Badge tone={p.status === 'paid' ? 'success' : p.status === 'cancelled' ? 'neutral' : 'warning'}>
                  {PAYOUT_STATUS_LABEL[p.status] ?? 'Por revisar'}
                </Badge>
              </Td>
              <Td className="text-ink-2">
                {p.status === 'paid' && (
                  <>
                    <strong>{p.method ? (payoutMethods[p.method] ?? p.method) : 'Pago registrado'}</strong>
                    {p.reference && <span className="block font-mono text-[13px]">Ref. {p.reference}</span>}
                    {p.paid_at && (
                      <time className="block text-[13px]" dateTime={p.paid_at}>
                        {dateTime(p.paid_at)}
                      </time>
                    )}
                  </>
                )}
                {p.notes ? (
                  <span className="block whitespace-pre-wrap">{p.notes}</span>
                ) : p.status === 'paid' ? null : (
                  '—'
                )}
              </Td>
              {actions ? <Td>{actions(p)}</Td> : null}
            </tr>
          ))}
        </Table>
      )}
      {(page > 0 || more) && (
        <nav className="flex flex-wrap items-center justify-center gap-3 p-3" aria-label="Páginas de liquidaciones">
          {page > 0 && (
            <Button variant="secondary" onClick={() => move(page - 1)}>
              Anterior
            </Button>
          )}
          <span role="status" className="text-sm">
            Página {page + 1}
          </span>
          {more && (
            <Button variant="secondary" onClick={() => move(page + 1)}>
              Siguiente
            </Button>
          )}
        </nav>
      )}
    </Card>
  );
}
