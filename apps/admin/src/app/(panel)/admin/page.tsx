'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { CalendarClock, ChevronRight, CreditCard, MessagesSquare, PackageCheck, RefreshCw, Store, UserMinus } from 'lucide-react';
import { Button, Card, ErrorBox, Loading, Notice, PageHeader, Stat } from '@/components/ui';
import { ago, money, RATE_SOURCE_LABEL } from '@/lib/format';
import { kora } from '@/lib/kora';
import type { PushHealth } from '@kora/api';

export default function AdminHome() {
  const q = useQuery({ queryKey: ['admin-dashboard'], queryFn: () => kora().api.admin.dashboard(), refetchInterval: 60_000 });
  if (q.isPending) return <Loading rows={6} />;
  if (q.isError) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const rate = d.rate as { available: boolean; rate?: number; source?: string; observed_at?: string; is_manual?: boolean; is_fallback?: boolean; reason?: string };
  const tasks = [
    { title: 'Pagos por verificar', count: d.payments_pending, href: '/admin/pagos', icon: CreditCard },
    { title: 'Productos por moderar', count: d.products_pending, href: '/admin/productos', icon: PackageCheck },
    { title: 'Reclamos abiertos', count: d.claims_open, href: '/admin/reclamos', icon: MessagesSquare,
      urgent: !!d.claims_escalated, note: d.claims_escalated ? d.claims_escalated + (d.claims_escalated === 1 ? ' escalado' : ' escalados') : '' },
    { title: 'Cuotas vencidas', count: d.overdue_installments, href: '/admin/cuotas', icon: CalendarClock, urgent: !!d.overdue_installments },
    { title: 'Tiendas por aprobar', count: d.stores_pending, href: '/admin/tiendas?tab=pending', icon: Store },
    { title: 'Solicitudes de borrado', count: d.deletion_requests, href: '/admin/usuarios?tab=deletions', icon: UserMinus },
  ].sort((a, b) => Number(!!b.count) - Number(!!a.count));
  return (
    <>
      <PageHeader eyebrow="Administración" title="Resumen de hoy" actions={
        <Button type="button" icon={RefreshCw} variant="secondary" disabled={q.isFetching}
          onClick={() => void q.refetch()}>{q.isFetching ? 'Actualizando…' : 'Actualizar'}</Button>
      } />
      {!rate.available ? (
        <div className="mb-5"><Notice tone="danger" title="No hay una tasa USD/VES válida">Los pagos en bolívares están bloqueados hasta que una fuente responda o fijes una tasa manual. <Link className="font-bold underline" prefetch={false} href="/admin/tasas">Ir a tasas</Link></Notice></div>
      ) : rate.source === 'demo' ? (
        <div className="mb-5"><Notice tone="warning" title="Usando la tasa de demostración">Esta tasa no es real. En producción desactiva la fuente «demo» y configura BCV o una tasa manual. <Link className="font-bold underline" prefetch={false} href="/admin/tasas">Ir a tasas</Link></Notice></div>
      ) : null}
      <h2 className="mb-3 text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">Requiere atención</h2>
      <ul className="mb-7 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line md:grid-cols-2 xl:grid-cols-3">
        {tasks.map(({ title, count, href, icon: Icon, note, urgent }) => (
          <li className="min-w-0 bg-surface" key={href}>
            <Link prefetch={false} href={href}
              className="flex h-full min-h-[56px] items-center gap-2.5 px-3 py-2 text-sm font-semibold transition-colors hover:bg-sunken focus-visible:-outline-offset-4 sm:min-h-[66px] sm:px-4">
              <Icon size={18} aria-hidden className={count ? 'shrink-0 text-brand' : 'shrink-0 text-ink-3'} />
              <span className="min-w-0 flex-1">{title}
                {note && <span className="block text-xs text-danger">{note}</span>}
              </span>
              <span className={`tabular min-w-7 rounded-lg px-1.5 py-1 text-center font-bold ${urgent ? 'bg-danger/10 text-danger' : count ? 'bg-brand/10 text-brand' : 'text-ink-3'}`}>{count}</span>
              <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mb-3 text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">Negocio</h2>
      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Pedidos hoy" value={d.orders_today} />
        <Stat label="Pedidos en curso" value={d.orders_open} href="/admin/pedidos" />
        <div className="col-span-2 min-[520px]:col-span-1"><Stat label="Ventas 30 días" value={money(d.gmv_30d_usd, 'USD')} /></div>
        <div className="col-span-2 min-[520px]:col-span-1"><Stat label="Cobrado 30 días" value={money(d.collected_30d_usd, 'USD')} tone="brand" /></div>
        <div className="col-span-2 min-[520px]:col-span-1"><Stat label="Ingreso de plataforma" value={money(d.platform_revenue_usd, 'USD')} hint="Comisiones y cargos" /></div>
        <div className="col-span-2 min-[520px]:col-span-1"><Stat label="Por pagar a vendedores" value={money(d.seller_payable_usd, 'USD')} href="/admin/liquidaciones" /></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="Tasa USD/VES en uso" actions={<Link prefetch={false} href="/admin/tasas" className="text-sm font-bold text-brand">Gestionar</Link>}>
          {rate.available ? (
            <div>
              <p className="tabular font-display text-4xl font-semibold">{money(rate.rate, 'VES')}</p>
              <p className="mt-1 text-sm text-ink-2">
                {RATE_SOURCE_LABEL[rate.source ?? ''] ?? rate.source} · observada {ago(rate.observed_at)}
                {rate.is_manual ? ' · fijada manualmente' : rate.is_fallback ? ' · fuente de respaldo' : ''}
              </p>
            </div>
          ) : (
            <p className="text-sm text-danger">Sin tasa válida.</p>
          )}
        </Card>
        <Card title="Reembolsos pendientes">
          <p className="tabular font-display text-4xl font-semibold">{money(d.refunds_due_usd, 'USD')}</p>
          <p className="mt-1 text-sm text-ink-2">Montos aprobados que aún no se han devuelto al comprador. Regístralos desde el detalle de cada pedido.</p>
        </Card>
        <PushCard />
      </div>
    </>
  );
}

/** Phone notifications: whether the dispatcher runs, and what Apple and Google say about delivery. */
function PushCard() {
  const q = useQuery({ queryKey: ['push-health'], queryFn: () => kora().api.admin.pushHealth(), refetchInterval: 60_000 });
  const h: PushHealth | undefined = q.data;
  return (
    <Card title="Avisos al teléfono">
      {q.isPending ? (
        <Loading rows={2} />
      ) : q.isError || !h ? (
        <p className="text-sm text-danger">No pudimos leer el estado de los avisos.</p>
      ) : (
        <div data-testid="push-health" className="space-y-3">
          <div>
            <p className="tabular font-display text-4xl font-semibold">{h.devices}</p>
            <p className="mt-1 text-sm text-ink-2">{h.devices === 1 ? 'dispositivo registrado' : 'dispositivos registrados'}</p>
          </div>
          <dl className="divide-y divide-line border-t border-line text-sm">
            <PushFigure label="Enviados en 24 horas" value={h.sent_24h} />
            <PushFigure label="Aceptados por Apple o Google" value={h.confirmed_24h} />
            <PushFigure label="Sin entregar" value={h.failed_24h} danger={h.failed_24h > 0} />
          </dl>
          {h.credentials_error ? (
            <Notice tone="danger" title="Credenciales de avisos rechazadas">
              Hay envíos rechazados por credenciales (último rechazo: {ago(h.credentials_error)}). Revisa Expo y las credenciales FCM/APNs antes de dar el canal por operativo.
            </Notice>
          ) : null}
          {h.stuck ? (
            <Notice tone="warning" title={h.stuck === 1 ? '1 aviso sin enviar' : `${h.stuck} avisos sin enviar`}>
              {h.stuck === 1 ? 'Espera' : 'Esperan'} hace más de 10 minutos. Revisa que la tarea programada push-dispatch y los secretos del Vault estén configurados.
            </Notice>
          ) : null}
        </div>
      )}
    </Card>
  );
}

function PushFigure({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-ink-2">{label}</dt>
      <dd className={`tabular font-bold ${danger ? 'text-danger' : 'text-ink'}`}>{value}</dd>
    </div>
  );
}
