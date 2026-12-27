'use client';
import Link from 'next/link';
import { CalendarClock, CreditCard, MessagesSquare, PackageCheck, Store, UserMinus } from 'lucide-react';
import { Button, Card, Loading, Notice } from '@/components/ui';
import { Figure, Incomplete, LastMonth, OverviewHeader, WorkList, useOverview } from '@/components/Overview';
import { dateTime, money, RATE_SOURCE_LABEL } from '@/lib/format';
import { run } from '@/lib/kora';
import { adminOverview, pushOverview } from '@/lib/overview';

export default function AdminHome() {
  const q = useOverview('admin-dashboard', async (actor, signal) =>
    adminOverview(await run(actor.client.rpc('admin_dashboard').abortSignal(signal))),
  );
  const health = useOverview('push-health', async (actor, signal) =>
    pushOverview(await run(actor.client.rpc('push_health').abortSignal(signal))),
  );
  const refresh = () => {
    void q.refetch({ cancelRefetch: false });
    void health.refetch({ cancelRefetch: false });
  };
  const d = q.isSuccess ? q.data : null;
  const h = health.isSuccess ? health.data : null;
  const rate = d?.rate;
  const busy = q.isFetching || health.isFetching;
  return (
    <div className="panel-overview">
      <OverviewHeader
        title="Resumen"
        eyebrow="Administración"
        fetching={busy}
        updated={d ? q.dataUpdatedAt : 0}
        refresh={refresh}
      />
      {q.isPending ? (
        <Loading rows={6} />
      ) : !d ? (
        <Notice tone="warning" title="No pudimos actualizar el resumen">
          Consulta las secciones del menú o{' '}
          <button className="font-bold underline min-h-11" type="button" onClick={refresh}>
            Reintentar
          </button>
          .
        </Notice>
      ) : (
        <>
          {Object.values(d).some((v) => v === null) && <Incomplete retry={refresh} />}
          {rate && (!rate.available || rate.source === 'demo') && (
            <div className="mb-4">
              <Notice
                tone={rate.available ? 'warning' : 'danger'}
                title={rate.available ? 'Usando la tasa de demostración' : 'No hay una tasa USD/VES válida'}
              >
                {rate.available
                  ? 'No uses esta referencia en operaciones reales.'
                  : 'Los pagos en bolívares están bloqueados hasta que esté disponible una tasa válida.'}{' '}
                <Link
                  className="font-bold underline inline-flex items-center min-h-11"
                  prefetch={false}
                  href="/admin/tasas"
                >
                  Ir a tasas
                </Link>
              </Notice>
            </div>
          )}
          <div className="overview-grid">
            <WorkList
              title="Tareas"
              prioritize
              items={[
                { title: 'Pagos por verificar', count: d.payments, href: '/admin/pagos', icon: CreditCard },
                {
                  title: 'Productos por moderar',
                  count: d.moderation,
                  href: '/admin/productos?tab=revision',
                  icon: PackageCheck,
                },
                {
                  title: 'Reclamos abiertos',
                  count: d.claims,
                  href: '/admin/reclamos',
                  icon: MessagesSquare,
                  urgent: !!d.escalated,
                  note: d.escalated ? d.escalated + (d.escalated === 1 ? ' escalado' : ' escalados') : undefined,
                },
                {
                  title: 'Cuotas vencidas',
                  count: d.overdue,
                  href: '/admin/cuotas',
                  icon: CalendarClock,
                  urgent: !!d.overdue,
                },
                { title: 'Tiendas por aprobar', count: d.stores, href: '/admin/tiendas?tab=pending', icon: Store },
                {
                  title: 'Solicitudes de borrado',
                  count: d.closures,
                  href: '/admin/usuarios?tab=deletions',
                  icon: UserMinus,
                },
              ]}
            />
            <div className="overview-column">
              <LastMonth sales={d.sales} collected={d.collected} />
              <div className="overview-stats overview-orders">
                <Figure label="Pedidos hoy" value={d.today} />
                <Figure label="Pedidos en curso" value={d.open} href="/admin/pedidos?estado=activos" />
              </div>
              <div className="overview-stats">
                <Figure
                  label="Ingreso de plataforma"
                  value={money(d.revenue, 'USD')}
                  note="Ventas propias, comisiones y cargos"
                />
                <Figure label="Por pagar a vendedores" value={money(d.payable, 'USD')} href="/admin/liquidaciones" />
              </div>
            </div>
          </div>
          <div className="overview-grid overview-support">
            <div className="overview-column">
              <div className="overview-stats single-figure">
                <Figure
                  label="Tasa USD/VES"
                  href="/admin/tasas"
                  value={rate?.available ? money(rate.rate, 'VES') : null}
                  note={
                    rate?.available
                      ? (RATE_SOURCE_LABEL[rate.source] ?? rate.source) +
                        ' · ' +
                        dateTime(rate.time) +
                        (rate.fallback ? ' · Respaldo' : '')
                      : rate
                        ? 'Sin tasa válida'
                        : 'Sin confirmar'
                  }
                />
              </div>
              <div className="overview-stats single-figure">
                <Figure
                  label="Reembolsos pendientes"
                  value={money(d.refunds, 'USD')}
                  href="/admin/pedidos?pago=refund_due"
                  note={d.refunds !== null && d.refunds > 0 ? 'Abre el pedido para revisar la devolución.' : undefined}
                />
              </div>
            </div>
            <Card title="Avisos al teléfono">
              {health.isPending ? (
                <Loading rows={2} />
              ) : !h ? (
                <div>
                  <p className="text-sm text-ink-2">No pudimos leer el estado de los avisos.</p>
                  <Button className="mt-3" variant="secondary" size="sm" onClick={() => void health.refetch()}>
                    Reintentar avisos
                  </Button>
                </div>
              ) : (
                <div data-testid="push-health" className="space-y-3">
                  <p className="text-sm text-ink-2">
                    <strong className="text-ink">{h.devices}</strong>{' '}
                    <span>{h.devices === 1 ? 'dispositivo registrado' : 'dispositivos registrados'}</span>
                  </p>
                  <dl className="overview-notices">
                    <PushFigure label="Enviados en 24 horas" value={h.sent} />
                    <PushFigure label="Aceptados por Apple o Google" value={h.confirmed} />
                    <PushFigure label="Envíos fallidos" value={h.failed} warn />
                    {h.rejected !== null && <PushFigure label="Rechazados por el proveedor" value={h.rejected} warn />}
                  </dl>
                  {h.denied && (
                    <Notice tone="danger" title="Credenciales de avisos rechazadas">
                      Último rechazo el {dateTime(h.denied)}. Revisa la configuración de Expo, FCM y APNs antes de dar
                      el canal por operativo.
                    </Notice>
                  )}
                  {!!h.stuck && (
                    <Notice
                      tone="warning"
                      title={h.stuck === 1 ? '1 aviso sin enviar' : h.stuck + ' avisos sin enviar'}
                    >
                      {h.stuck === 1 ? 'Lleva' : 'Llevan'} más de 10 minutos en espera. Revisa que la tarea programada
                      push-dispatch y los secretos del Vault estén configurados.
                    </Notice>
                  )}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
function PushFigure({ label, value, warn }: { label: string; value: number | null; warn?: boolean }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={warn && value ? 'text-danger' : 'text-ink'}>{value ?? '—'}</dd>
    </div>
  );
}
