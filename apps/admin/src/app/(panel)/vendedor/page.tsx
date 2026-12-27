'use client';
import Link from 'next/link';
import { Boxes, MessagesSquare, PackageOpen, Plus, Truck } from 'lucide-react';
import { LinkButton, Loading, Notice } from '@/components/ui';
import { Figure, Incomplete, LastMonth, OverviewHeader, WorkList, useOverview } from '@/components/Overview';
import { money } from '@/lib/format';
import { run } from '@/lib/kora';
import { sellerOverview } from '@/lib/overview';
import { useStore } from '@/lib/store';

export default function SellerHome() {
  const { store } = useStore();
  const s = store!;
  const query = useOverview(
    'seller-dashboard',
    async (actor, signal) =>
      sellerOverview(await run(actor.client.rpc('seller_dashboard', { p_store_id: s.id }).abortSignal(signal))),
    s.id,
  );
  const d = query.isSuccess ? query.data : null;
  const refresh = () => void query.refetch({ cancelRefetch: false });
  return (
    <div className="panel-overview">
      <OverviewHeader
        title="Resumen"
        eyebrow={s.name}
        fetching={query.isFetching}
        updated={d ? query.dataUpdatedAt : 0}
        refresh={refresh}
      >
        <LinkButton href="/vendedor/productos/nuevo" icon={Plus}>
          Nuevo producto
        </LinkButton>
      </OverviewHeader>
      {s.status !== 'active' && (
        <div className="mb-4">
          <Notice
            tone={s.status === 'suspended' ? 'danger' : 'warning'}
            title={s.status === 'suspended' ? 'Tu tienda está suspendida' : 'Tu tienda está en revisión'}
          >
            {s.status === 'suspended'
              ? 'Tus productos no se muestran. Contacta al equipo de MAYAMI para revisar tu caso.'
              : 'Puedes cargar productos. Se publicarán cuando activemos la tienda.'}
          </Notice>
        </div>
      )}
      {query.isPending ? (
        <Loading rows={4} />
      ) : !d ? (
        <Notice tone="warning" title="No pudimos actualizar el resumen">
          Consulta las secciones del menú o{' '}
          <button type="button" className="font-bold underline min-h-11" onClick={refresh}>
            Reintentar
          </button>
          .
        </Notice>
      ) : (
        <>
          {(Object.values(d).some((v) => v === null) || d.catalog.some((row) => row.count === null)) && (
            <Incomplete retry={refresh} />
          )}
          <div className="overview-grid">
            <WorkList
              title="Pedidos y atención"
              items={[
                { title: 'Por preparar', count: d.prepare, href: '/vendedor/pedidos?etapa=prepare', icon: PackageOpen },
                { title: 'En camino', count: d.transit, href: '/vendedor/pedidos?etapa=transit', icon: Truck },
                {
                  title: 'Reclamos por atender',
                  count: d.claims,
                  href: '/vendedor/reclamos?estado=pendientes',
                  icon: MessagesSquare,
                  urgent: !!d.claims,
                },
                {
                  title: 'Variantes con stock bajo',
                  count: d.stock,
                  href: '/vendedor/productos?tab=stock',
                  icon: Boxes,
                },
              ]}
            />
            <div className="overview-column">
              <LastMonth sales={d.sales} units={d.units} />
              <div className="overview-stats single-figure">
                <Figure
                  label="Saldo contable"
                  href="/vendedor/balance"
                  value={money(d.available, 'USD')}
                  note={
                    <>
                      Programado {money(d.scheduled, 'USD')}
                      <br />
                      Ventas en curso {money(d.pending, 'USD')}
                    </>
                  }
                />
              </div>
            </div>
          </div>
          <div className="overview-catalog">
            <WorkList
              title="Catálogo"
              items={d.catalog.map(({ key, label, count }) => ({
                title: label,
                count,
                href: '/vendedor/productos?estado=' + key,
              }))}
            >
              <Link prefetch={false} href="/vendedor/productos">
                Ver productos
              </Link>
            </WorkList>
          </div>
        </>
      )}
    </div>
  );
}
