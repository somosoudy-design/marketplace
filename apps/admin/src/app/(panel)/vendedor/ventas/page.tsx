'use client';
import { FLOW_LABEL, PAYMENT_STATUS_LABEL, variantDisplayTitle } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useSteps } from '@/components/Fulfillment';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Input,
  Loading,
  Notice,
  PageHeader,
  Select,
  Table,
  Td,
} from '@/components/ui';
import { date, money } from '@/lib/format';
import { rpc } from '@/lib/kora';
import { useStore } from '@/lib/store';
import { cents } from '@/lib/settlement';
import '@/components/payouts.css';

type Sale = {
  id: string;
  order_number: string;
  placed_at: string;
  order_status: string;
  payment_status: string;
  fulfillment_status: string;
  flow: string;
  title: string;
  variant_title: string | null;
  quantity: number;
  refunded_qty: number;
  unit_price_usd: number;
  line_total_usd: number;
  refunded_usd: number;
  commission_pct: number;
  commission_usd: number;
  net_usd: number;
};
const clean = (s: string) =>
  s
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const cancelled = (s: Sale) => s.order_status === 'cancelled' || s.fulfillment_status === 'cancelled';
const hasRefund = (s: Sale) => s.refunded_qty > 0 || Number(s.refunded_usd) > 0;

export default function SellerSales() {
  const { store } = useStore();
  return <Sales key={store!.id} store={store!} />;
}

function Sales({ store }: { store: { id: string; name: string } }) {
  const [days, setDays] = useState(30);
  const size = 25;
  const [page, setPage] = useState(0);
  const summary = useRef<HTMLParagraphElement>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { label } = useSteps();
  const q = useQuery({
    queryKey: ['seller-sales', store.id, days],
    queryFn: () => rpc<Sale[]>('seller_sales', { p_store_id: store.id, p_days: days }),
  });
  const data = q.data ?? [];
  const term = clean(search);
  const visible = data.filter(
    (s) =>
      (!term || clean([s.title, s.variant_title, s.order_number].join(' ')).includes(term)) &&
      (!status ||
        (status === 'cancelled'
          ? cancelled(s)
          : !cancelled(s) && (status === 'refund' ? hasRefund(s) : status === 'active'))),
  );
  const last = Math.max(0, Math.ceil(visible.length / size) - 1);
  const current = Math.min(page, last);
  const first = current * size;
  function turn(n: number) {
    setPage(n);
    summary.current?.focus({ preventScroll: true });
    summary.current?.scrollIntoView({ block: 'start' });
  }
  const contributing = visible.filter((s) => !cancelled(s));
  const sum = (k: 'line_total_usd' | 'refunded_usd' | 'commission_usd' | 'net_usd') =>
    contributing.reduce((a, s) => a + cents(Number(s[k])), 0);
  const returns = contributing.some(hasRefund);
  const gross = sum('line_total_usd');
  const refunds = sum('refunded_usd');
  const clear = () => {
    setSearch('');
    setPage(0);
    setStatus('');
  };
  return (
    <>
      <PageHeader
        eyebrow={store.name}
        title="Ventas y comisiones"
        description="Consulta el saldo por cobrar en Balance."
        actions={
          <Select
            aria-label="Periodo"
            value={days}
            onChange={(e) => {
              setDays(Number(e.target.value));
              clear();
            }}
            className="w-auto"
          >
            <option value={7}>Últimos 7 días</option>
            <option value={30}>Últimos 30 días</option>
            <option value={90}>Últimos 90 días</option>
            <option value={365}>Últimos 365 días</option>
          </Select>
        }
      />
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorBox error={q.error} onRetry={() => q.refetch()} />
      ) : !data.length ? (
        <Card>
          <Empty title="Sin ventas en este periodo" body="Prueba con un periodo más amplio." />
        </Card>
      ) : (
        <>
          {data.length >= 500 && (
            <div className="mb-4">
              <Notice tone="warning" title="Solo las últimas 500 líneas de venta">
                La búsqueda y los totales cubren las líneas recibidas. Elige un periodo más corto para revisar los
                detalles.
              </Notice>
            </div>
          )}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Input
              type="search"
              autoComplete="off"
              className="min-w-0 flex-[2_1_240px]"
              aria-label="Buscar venta por producto o pedido"
              placeholder="Producto o pedido"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
            <Select
              className="min-w-0 flex-[1_1_190px]"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
              aria-label="Filtrar ventas"
            >
              <option value="">Todos los movimientos</option>
              <option value="active">Sin cancelaciones</option>
              <option value="refund">Con reembolso</option>
              <option value="cancelled">Canceladas</option>
            </Select>
          </div>
          {contributing.length > 0 && (
            <>
              <section
                className="settlement-stats sales-stats mb-4 rounded-[20px] border border-line bg-surface"
                aria-label="Totales de ventas visibles"
              >
                <dl>
                  <div className="settlement-free">
                    <dt>{returns ? 'Después de reembolsos' : 'Neto de productos'}</dt>
                    <dd>{money((returns ? gross - refunds : sum('net_usd')) / 100, 'USD')}</dd>
                    <dd>
                      {returns
                        ? 'Antes de comisiones. Consulta los ajustes en Balance.'
                        : 'Después de comisiones. No incluye entregas ni cancelaciones.'}
                    </dd>
                  </div>
                  <div>
                    <dt>Importe original</dt>
                    <dd>{money(gross / 100, 'USD')}</dd>
                  </div>
                  <div>
                    <dt>Reembolsos</dt>
                    <dd>{money(refunds / 100, 'USD')}</dd>
                  </div>
                  <div>
                    <dt>{returns ? 'Comisión original' : 'Comisiones'}</dt>
                    <dd>{money(sum('commission_usd') / 100, 'USD')}</dd>
                  </div>
                  <div>
                    <dt>Pedidos vigentes</dt>
                    <dd>{new Set(contributing.map((s) => s.order_number)).size}</dd>
                  </div>
                </dl>
              </section>
            </>
          )}
          <Card
            title="Movimientos"
            padded={false}
            actions={
              <Link
                prefetch={false}
                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand"
                href="/vendedor/balance"
              >
                Ver balance
              </Link>
            }
          >
            <p
              ref={summary}
              tabIndex={-1}
              className="scroll-mt-20 border-b border-line px-5 py-3 text-sm text-ink-2"
              role="status"
            >
              {last
                ? `${first + 1}–${Math.min(first + size, visible.length)} de ${visible.length}`
                : `${visible.length} de ${data.length}`}{' '}
              {data.length === 1 ? 'línea' : 'líneas'}
              {last ? ' · Los totales incluyen todas las páginas.' : ''}
              {visible.length !== contributing.length ? ' · Las cancelaciones no suman.' : ''}
            </p>
            {!visible.length ? (
              <div className="p-4 text-center">
                <p>Sin coincidencias en este periodo.</p>
                <Button variant="ghost" onClick={clear}>
                  Limpiar filtros
                </Button>
              </div>
            ) : (
              <Table className="sales-list" head={['Pedido', 'Producto', 'Importe', 'Comisión', 'Neto', 'Entrega']}>
                {visible.slice(first, first + size).map((s) => (
                  <tr key={s.id}>
                    <Td>
                      <strong>{s.order_number}</strong>
                      <time className="block text-[13px] text-ink-2" dateTime={s.placed_at}>
                        {date(s.placed_at)}
                      </time>
                      <span className="block text-[12px] text-ink-2">
                        {PAYMENT_STATUS_LABEL[s.payment_status] ?? 'Pago por confirmar'}
                      </span>
                    </Td>
                    <Td className="max-w-[280px]">
                      <p className="font-semibold">{s.title}</p>
                      <p className="text-[13px] text-ink-2">
                        {[
                          variantDisplayTitle(s.variant_title),
                          s.quantity === 1 ? '1 unidad' : s.quantity + ' unidades',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </Td>
                    <Td>
                      <p className="font-semibold">{money(s.line_total_usd, 'USD')}</p>
                      {hasRefund(s) && (
                        <span className="text-[13px] text-ink-2">
                          Reembolso de {money(s.refunded_usd, 'USD')}
                          {s.refunded_qty > 0 ? ' (' + s.refunded_qty + ' ud.)' : ''}
                        </span>
                      )}
                    </Td>
                    <Td>
                      {cancelled(s) ? (
                        '—'
                      ) : (
                        <>
                          {money(s.commission_usd, 'USD')}
                          <span className="block text-[13px] text-ink-2">
                            {hasRefund(s) ? 'Original · ' : ''}
                            {Number(s.commission_pct).toLocaleString('es-VE')} %
                          </span>
                        </>
                      )}
                    </Td>
                    <Td>
                      {cancelled(s) ? (
                        '—'
                      ) : hasRefund(s) ? (
                        <Link
                          prefetch={false}
                          href="/vendedor/balance"
                          className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-brand underline"
                        >
                          Consultar balance
                        </Link>
                      ) : (
                        <strong>{money(s.net_usd, 'USD')}</strong>
                      )}
                    </Td>
                    <Td>
                      {cancelled(s) ? <Badge>Cancelada</Badge> : label(s.flow, s.fulfillment_status)}
                      <span className="block text-[12px] text-ink-2">{FLOW_LABEL[s.flow] ?? ''}</span>
                    </Td>
                  </tr>
                ))}
              </Table>
            )}
            {last > 0 && (
              <nav
                aria-label="Páginas de ventas"
                className="flex flex-wrap items-center justify-center gap-2 border-t border-line p-3"
              >
                <Button size="sm" variant="secondary" disabled={!current} onClick={() => turn(current - 1)}>
                  Anterior
                </Button>
                <span className="text-sm tabular">
                  {current + 1} / {last + 1}
                </span>
                <Button size="sm" variant="secondary" disabled={current === last} onClick={() => turn(current + 1)}>
                  Siguiente
                </Button>
              </nav>
            )}
          </Card>
        </>
      )}
    </>
  );
}
