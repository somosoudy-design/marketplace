'use client';
import { MODERATION_LABEL, presentAvailability } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { Pagination } from '@/components/Pagination';
import { useProductFilters, catalogPageSize, moveCatalogPage, nameFilter } from '@/lib/product-filters';
import { useListQuery, usePanelTab } from '@/lib/panel-filters';
import { StockTable } from '@/components/StockTable';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  Table,
  Tabs,
  Td,
  Thumb,
} from '@/components/ui';
import { ago, money, moderationTone } from '@/lib/format';
import { catalogImage, db, run } from '@/lib/kora';
import { useLeaveForm } from '@/components/DraftBoundary';
import { useStore } from '@/lib/store';

type Row = {
  id: string;
  title: string;
  availability: string;
  moderation_status: string;
  moderation_note: string | null;
  base_price_usd: string;
  updated_at: string;
  product_images: { path: string; sort: number }[];
  product_variants: { stock: number | null; active: boolean }[];
};

export default function SellerProducts() {
  const { store } = useStore();
  const leave = useLeaveForm();
  const router = useRouter();
  const [tab, setTab] = usePanelTab(['products', 'stock'] as const);
  const {
    filters: { query, state, page },
    change,
    reset,
  } = useProductFilters();
  const setQuery = (query: string) => change({ query });
  const top = useRef<HTMLDivElement>(null);
  const term = useListQuery(query);
  const q = useQuery({
    queryKey: ['seller-products', store!.id, term, state, page],
    queryFn: () => {
      let r = db('products')
        .select(
          'id, title, availability, moderation_status, moderation_note, base_price_usd, updated_at, product_images(path, sort), product_variants(stock, active)',
        )
        .eq('store_id', store!.id);
      if (term) r = r.ilike('title', nameFilter(term));
      if (state) r = r.eq('moderation_status', state);
      return run<Row[]>(
        r
          .order('updated_at', { ascending: false })
          .order('id')
          .range(page * catalogPageSize, (page + 1) * catalogPageSize),
      );
    },
    enabled: tab === 'products',
  });
  return (
    <>
      <PageHeader
        eyebrow={store!.name}
        title="Productos"
        description="Las categorías sensibles requieren revisión. El resto se publica al guardar si tu tienda está activa."
        actions={
          <LinkButton href="/vendedor/productos/nuevo" icon={Plus}>
            Nuevo producto
          </LinkButton>
        }
      />
      <Tabs
        value={tab}
        onChange={(next) => {
          if (next !== tab) leave(() => setTab(next));
        }}
        items={[
          { value: 'products', label: 'Catálogo' },
          { value: 'stock', label: 'Inventario' },
        ]}
      />
      {tab === 'stock' ? (
        <StockTable storeId={store!.id} />
      ) : (
        <>
          <div className="product-filters" ref={top} tabIndex={-1}>
            <div className="relative min-w-0">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
              <Input
                aria-label="Buscar productos"
                type="search"
                placeholder="Buscar por nombre"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select aria-label="Estado del producto" value={state} onChange={(e) => change({ state: e.target.value })}>
              <option value="">Todos los estados</option>
              {Object.entries(MODERATION_LABEL).map(([status, label]) => (
                <option key={status} value={status}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <Card padded={false}>
            {q.isPending ? (
              <Loading />
            ) : q.isError ? (
              <ErrorBox error={q.error} onRetry={() => q.refetch()} />
            ) : !q.data.length ? (
              <Empty
                title={
                  page
                    ? 'No quedan productos en esta página'
                    : query || state
                      ? 'Sin resultados'
                      : 'Aún no tienes productos'
                }
                body={
                  page || query || state
                    ? undefined
                    : 'Crea tu primer producto con fotos propias, variantes e inventario.'
                }
                action={
                  query || state ? (
                    <Button type="button" variant="secondary" onClick={reset}>
                      Limpiar filtros
                    </Button>
                  ) : page ? undefined : (
                    <LinkButton href="/vendedor/productos/nuevo" icon={Plus}>
                      Nuevo producto
                    </LinkButton>
                  )
                }
              />
            ) : (
              <Table className="panel-catalog seller-catalog" head={['Producto', 'Precio', 'Inventario', 'Estado']}>
                {q.data.slice(0, catalogPageSize).map((p) => {
                  const img = [...p.product_images].sort((a, b) => a.sort - b.sort)[0];
                  const tracked = p.product_variants.filter((v) => v.active && v.stock !== null);
                  return (
                    <tr
                      key={p.id}
                      className="cursor-pointer hover:bg-sunken/50"
                      onClick={() => router.push(`/vendedor/productos/editar?id=${p.id}`)}
                    >
                      <Td>
                        <div className="flex items-center gap-3">
                          <Thumb src={catalogImage(img?.path)} alt={p.title} size={36} />
                          <div className="min-w-0">
                            <Link
                              href={`/vendedor/productos/editar?id=${p.id}`}
                              className="catalog-title font-semibold hover:text-brand"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {p.title}
                            </Link>
                            <span className="catalog-sub">Actualizado {ago(p.updated_at)}</span>
                          </div>
                        </div>
                      </Td>
                      <Td className="tabular">
                        <span className="catalog-price">{money(p.base_price_usd, 'USD')}</span>
                        <span className="catalog-sub">{presentAvailability(p.availability as never).label}</span>
                      </Td>
                      <Td className="tabular">
                        {tracked.length ? (
                          <>
                            {tracked.reduce((a, v) => a + (v.stock ?? 0), 0)}
                            {p.product_variants.some((v) => v.active && v.stock === null) ? (
                              <span className="catalog-sub">Solo variantes con control</span>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-ink-3">
                            {p.product_variants.some((v) => v.active) ? 'Sin control' : 'Sin variantes activas'}
                          </span>
                        )}
                      </Td>
                      <Td className="catalog-seller-state">
                        <Badge tone={moderationTone[p.moderation_status]}>
                          {MODERATION_LABEL[p.moderation_status]}
                        </Badge>
                        {p.moderation_note && ['rejected', 'suspended'].includes(p.moderation_status) ? (
                          <span className="mt-1 block text-[12px] text-danger">{p.moderation_note}</span>
                        ) : null}
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Card>
          <Pagination
            label="productos"
            page={page}
            more={(q.data?.length ?? 0) > catalogPageSize}
            busy={q.isFetching}
            change={(next) => moveCatalogPage(top.current, () => change({ page: next }))}
          />
        </>
      )}
    </>
  );
}
