'use client';
import { MODERATION_LABEL, presentAvailability } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Pagination } from '@/components/Pagination';
import { useProductFilters, catalogPageSize, moveCatalogPage, nameFilter } from '@/lib/product-filters';
import { useListQuery, usePanelTab } from '@/lib/panel-filters';
import { ProductReview, type ProductRow } from '@/components/ProductReview';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Input,
  Loading,
  PageHeader,
  Select,
  Table,
  Tabs,
  Td,
  Thumb,
} from '@/components/ui';
import { ago, money, moderationTone } from '@/lib/format';
import { useCategoriesIndex, useStoresIndex } from '@/lib/hooks';
import { catalogImage, db, run } from '@/lib/kora';

const STATUSES = ['pending', 'in_review', 'published', 'rejected', 'suspended'] as const;
const SELECT =
  'id, slug, title, subtitle, description, highlights, base_price_usd, compare_at_usd, availability, moderation_status, moderation_note, is_demo, source_url, source_provider, origin, updated_at, store_id, category_id, product_images(path, sort), product_variants(id, title, sku, price_usd, stock, active)';

export default function ProductsPage() {
  const [status, setStatus] = usePanelTab(STATUSES);
  const {
    filters: { query, storeId, page },
    change,
  } = useProductFilters();
  const top = useRef<HTMLDivElement>(null);
  const setQuery = (query: string) => change({ query });
  const setStoreId = (storeId: string) => change({ storeId });
  const [open, setOpen] = useState<ProductRow | null>(null);
  const stores = useStoresIndex();
  const cats = useCategoriesIndex();

  const counts = useQuery({
    queryKey: ['admin-products', 'counts'],
    queryFn: async () => {
      const out: Record<string, number> = {};
      await Promise.all(
        STATUSES.map(async (s) => {
          const { count, error } = await db('products')
            .select('id', { count: 'exact', head: true })
            .eq('moderation_status', s);
          if (error) throw error;
          out[s] = count ?? 0;
        }),
      );
      return out;
    },
  });
  const term = useListQuery(query);
  const list = useQuery({
    queryKey: ['admin-products', status, term, storeId, page],
    queryFn: () => {
      let q = db('products').select(SELECT).eq('moderation_status', status);
      if (term) q = q.ilike('title', nameFilter(term));
      if (storeId) q = q.eq('store_id', storeId);
      return run<ProductRow[]>(
        q
          .order('updated_at', { ascending: status === 'pending' })
          .order('id')
          .range(page * catalogPageSize, (page + 1) * catalogPageSize),
      );
    },
  });
  const cat = (id: string) => cats.list.find((c) => c.id === id);

  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Productos y moderación"
        description="Revisa cada ficha. La tienda verá el motivo si rechazas o suspendes un producto."
      />
      {counts.isError && (
        <p role="status" className="mb-2 text-sm text-ink-2">
          No pudimos actualizar los totales.{' '}
          <button type="button" className="min-h-11 font-semibold text-brand" onClick={() => counts.refetch()}>
            Reintentar
          </button>
        </p>
      )}
      <div className="moderation-tabs">
        <Tabs
          value={status}
          onChange={(next) => {
            change({ page: 0 });
            setStatus(next);
          }}
          items={STATUSES.map((s) => ({
            value: s,
            label: MODERATION_LABEL[s]!,
            count: counts.isError ? undefined : counts.data?.[s],
          }))}
        />
      </div>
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
        <Select aria-label="Tienda" value={storeId} onChange={(e) => setStoreId(e.target.value)} className="min-w-0">
          <option value="">Todas las tiendas</option>
          {stores.list.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </div>
      {stores.error ? <p className="mb-3 text-sm text-ink-2">No se cargaron todas las tiendas.</p> : null}
      <Card padded={false}>
        {list.isPending ? (
          <Loading />
        ) : list.isError ? (
          <ErrorBox error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data.length ? (
          <Empty
            title={
              page
                ? 'No quedan productos en esta página'
                : term || storeId
                  ? 'Sin coincidencias'
                  : status === 'pending'
                    ? 'Nada por moderar'
                    : 'Sin productos en este estado'
            }
            action={
              term || storeId ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setQuery('');
                    setStoreId('');
                  }}
                >
                  Limpiar filtros
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table className="panel-catalog" head={['Producto', 'Tienda', 'Precio', 'Estado', 'Ficha']}>
            {list.data.slice(0, catalogPageSize).map((p) => {
              const img = [...p.product_images].sort((a, b) => a.sort - b.sort)[0];
              const c = cat(p.category_id);
              return (
                <tr
                  key={p.id}
                  className="cursor-pointer hover:bg-sunken/50"
                  onClick={(event) => {
                    event.currentTarget.querySelector('button')?.focus({ preventScroll: true });
                    setOpen(p);
                  }}
                >
                  <Td>
                    <div className="flex items-center gap-3">
                      <Thumb src={catalogImage(img?.path)} alt={p.title} size={36} />
                      <div className="min-w-0">
                        <button type="button" className="catalog-title text-left font-semibold hover:text-brand">
                          {p.title}
                        </button>
                        <span className="catalog-sub">
                          {c?.name ?? 'Sin categoría'}
                          {p.is_demo ? ' · demo' : ''}
                        </span>
                        {c && c.risk_level !== 'low' ? <Badge tone="danger">Sensible</Badge> : null}
                      </div>
                    </div>
                  </Td>
                  <Td>{stores.name(p.store_id)}</Td>
                  <Td className="tabular">
                    <span className="catalog-price">{money(p.base_price_usd, 'USD')}</span>
                    <span className="catalog-sub">{presentAvailability(p.availability as never).label}</span>
                  </Td>
                  <Td>
                    <Badge tone={moderationTone[p.moderation_status]}>{MODERATION_LABEL[p.moderation_status]}</Badge>
                    <span className="catalog-sub">Actualizado {ago(p.updated_at)}</span>
                  </Td>
                  <Td>
                    <Link
                      href={`/admin/productos/editar?id=${encodeURIComponent(p.id)}&store=${encodeURIComponent(p.store_id)}`}
                      onClick={(event) => event.stopPropagation()}
                      className="catalog-edit inline-flex min-h-[44px] items-center font-semibold text-brand"
                    >
                      Editar ficha
                    </Link>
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
        more={(list.data?.length ?? 0) > catalogPageSize}
        busy={list.isFetching}
        change={(next) => moveCatalogPage(top.current, () => change({ page: next }))}
      />
      <ProductReview
        product={open}
        storeName={open ? stores.name(open.store_id) : ''}
        category={open ? cat(open.category_id) : undefined}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
