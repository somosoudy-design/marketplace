'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useToast } from './toast';
import { Badge, Button, Card, Empty, ErrorBox, Input, Loading, Table, Tabs, Td } from './ui';
import { useUnsavedDraft } from './DraftBoundary';
import { Pagination } from './Pagination';
import { money } from '@/lib/format';
import { useStoresIndex } from '@/lib/hooks';
import { koraForActor, run } from '@/lib/kora';
import { useAuth } from '@/lib/auth';
import { useListQuery } from '@/lib/panel-filters';
import { moveCatalogPage } from '@/lib/product-filters';
import { stockInput } from '@/lib/stock-input';
import { stockList, matchesStock, perStockPage, type StockRow as V } from '@/lib/stock-list';

export function StockTable({ storeId, admin }: { storeId?: string; admin?: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  const stores = useStoresIndex();
  const [tab, setTab] = useState<'low' | 'all'>('low');
  const { userId } = useAuth();
  const sending = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const term = useListQuery(query);
  const [page, setPage] = useState(0);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<Record<string, { text: string; row: V }>>({});
  const n = Object.keys(draft).length;
  useUnsavedDraft(n > 0);
  function discard(id: string) {
    if (n === 1) setPending(false);
    setDraft(({ [id]: _drop, ...rest }) => rest);
  }
  const draftsOnly = pending && n > 0;
  const dataPage = term ? null : page;
  const q = useQuery({
    queryKey: ['stock', userId, storeId, tab, dataPage],
    queryFn: ({ signal }) => stockList({ actorId: userId!, storeId, low: tab === 'low', page: dataPage, signal }),
    enabled: !!userId,
    staleTime: 15000,
  });
  const filtered = useMemo(
    () => (term ? (q.data?.rows ?? []).filter((x) => matchesStock(x, term)) : (q.data?.rows ?? [])),
    [q.data, term],
  );
  const total = term ? filtered.length : (q.data?.total ?? 0);
  const visible = draftsOnly
    ? Object.values(draft).map(({ row }) => q.data?.rows.find((v) => v.id === row.id) ?? row)
    : term
      ? filtered.slice(page * perStockPage, (page + 1) * perStockPage)
      : filtered;
  const save = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async (v: V) => {
      const edit = draft[v.id];
      const next = stockInput(edit?.text ?? '');
      if (!edit || edit.row.stock == null || next == null) throw new Error('Escribe una cantidad válida.');
      if (!userId) throw new Error('Vuelve a entrar para actualizar el inventario.');
      const actor = await koraForActor(userId);
      const original = edit.row;
      const conflict = 'No se guardó el cambio. Revisa las existencias actuales antes de volver a editar.';
      if (
        !original.updated_at ||
        original.products.id !== v.products.id ||
        (storeId && storeId !== original.products.store_id)
      )
        throw new Error(conflict);
      // A sale, a replaced option or another edit must never be overwritten by this draft.
      let updated;
      try {
        updated = await run<{ id: string; stock: number } | null>(
          actor.client
            .from('product_variants')
            .update({ stock: next })
            .eq('id', v.id)
            .eq('product_id', original.products.id)
            .eq('stock', original.stock)
            .eq('updated_at', original.updated_at)
            .select('id,stock')
            .maybeSingle(),
        );
      } catch {
        throw new Error('No pudimos confirmar el cambio. Revisa la cantidad actual antes de volver a guardar.');
      }
      await actor.assertCurrent();
      if (!updated || updated.id !== v.id || updated.stock !== next) throw new Error(conflict);
    },
    onSuccess: (_, v) => {
      toast.ok('Inventario actualizado');
      discard(v.id);
      for (const key of ['seller-products', 'seller-dashboard', 'admin-products', 'admin-dashboard'])
        void qc.invalidateQueries({ queryKey: [key] });
    },
    onSettled: async () => {
      try {
        await qc.invalidateQueries({ queryKey: ['stock'] });
      } finally {
        sending.current = false;
      }
    },
  });
  const clear = () => {
    setPage(0);
    setQuery('');
    setPending(false);
  };
  return (
    <>
      <Tabs
        value={tab}
        onChange={(t) => {
          setPage(0);
          setTab(t);
          setPending(false);
        }}
        items={[
          { value: 'low', label: 'Bajo o agotado' },
          { value: 'all', label: 'Todo el inventario' },
        ]}
      />
      <div ref={top} tabIndex={-1} className="stock-controls">
        <label className="relative block min-w-0">
          <Search
            size={16}
            aria-hidden
            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-ink-3"
          />
          <Input
            type="search"
            aria-label="Buscar en inventario"
            placeholder="Producto, variante o SKU"
            className="pl-10!"
            value={query}
            onChange={(e) => {
              setPage(0);
              setQuery(e.target.value);
              setPending(false);
            }}
          />
        </label>
        <span role="status" className="text-[13px] text-ink-2">
          {q.isError
            ? ''
            : q.isPending || term !== query.trim()
              ? 'Buscando…'
              : draftsOnly
                ? 'Cambios sin guardar'
                : total === 1
                  ? '1 variante'
                  : total + ' variantes'}
        </span>
        {n > 0 && (
          <button
            type="button"
            className="min-h-11 font-semibold text-sm text-brand"
            aria-pressed={draftsOnly}
            onClick={() => setPending(!draftsOnly)}
          >
            {draftsOnly ? 'Volver a la lista' : 'Ver cambios (' + n + ')'}
          </button>
        )}
      </div>
      {q.isError && <ErrorBox error={q.error} onRetry={() => q.refetch()} />}
      {(!q.isError || draftsOnly) && (
        <Card padded={false}>
          {q.isPending && !draftsOnly ? (
            <Loading />
          ) : !visible.length ? (
            <Empty
              title={
                page
                  ? 'No hay más variantes'
                  : term
                    ? 'Sin coincidencias'
                    : tab === 'low'
                      ? 'Nada con poco inventario'
                      : 'Sin variantes con inventario controlado'
              }
              body={tab === 'low' && !page ? 'Aquí aparecen las variantes con 3 unidades o menos.' : undefined}
              action={
                !page && (tab === 'low' || term) ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      if (tab === 'low') {
                        setTab('all');
                        setPage(0);
                      } else clear();
                    }}
                  >
                    {tab === 'low' ? 'Ver todo el inventario' : 'Quitar búsqueda'}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <Table className="stock-table" head={['Producto', 'Variante', 'Precio', 'Inventario', '']}>
              {visible.map((v) => {
                const edit = draft[v.id];
                const invalid = !!edit && stockInput(edit.text) == null;
                const changed = !!edit && (edit.row.stock !== v.stock || edit.row.updated_at !== v.updated_at);
                const message = changed
                  ? 'La variante cambió. Ahora hay ' + v.stock + '. Descarta tu edición para actualizarla.'
                  : invalid
                    ? 'Escribe un número entero. Usa 0 si se agotó.'
                    : null;
                return (
                  <tr key={v.id}>
                    <Td className="font-semibold">
                      {v.products.title}
                      {admin && <span className="catalog-sub">{stores.name(v.products.store_id)}</span>}
                    </Td>
                    <Td>
                      {v.title || 'Única'}
                      {v.sku && <span className="catalog-sub font-mono">{v.sku}</span>}
                    </Td>
                    <Td className="tabular">{money(v.price_usd, 'USD')}</Td>
                    <Td>
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          aria-label={`Inventario de ${v.products.title}${v.title ? ', ' + v.title : ''}`}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          aria-invalid={!!message}
                          aria-describedby={message ? 'stock-' + v.id : undefined}
                          className="min-h-11 w-24! max-w-full shrink-0"
                          value={edit?.text ?? String(v.stock ?? '')}
                          readOnly={q.isError || changed || (save.isPending && save.variables?.id === v.id)}
                          onChange={(e) => {
                            const text = e.target.value;
                            if (save.isError && save.variables?.id === v.id) save.reset();
                            if (text === String(v.stock)) discard(v.id);
                            else setDraft((d) => ({ ...d, [v.id]: { text, row: d[v.id]?.row ?? v } }));
                          }}
                        />
                        {!v.active ? (
                          <Badge>Inactiva</Badge>
                        ) : v.stock === 0 ? (
                          <Badge tone="danger">Agotado</Badge>
                        ) : (v.stock ?? 0) <= 3 ? (
                          <Badge tone="warning">Bajo</Badge>
                        ) : null}
                      </div>
                      {edit && save.isError && save.variables?.id === v.id && !changed && (
                        <p role="alert" className="mt-2 max-w-52 text-xs font-semibold text-danger">
                          {save.error.message}
                        </p>
                      )}
                      {message && (
                        <p id={'stock-' + v.id} className="mt-1 max-w-52 text-xs text-danger">
                          {message}
                        </p>
                      )}
                    </Td>
                    <Td className="text-right">
                      <div className="stock-actions">
                        {edit && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              disabled={!!message || save.isPending || q.isError || q.isFetching}
                              loading={save.isPending && save.variables?.id === v.id}
                              onClick={() => {
                                if (!sending.current) {
                                  sending.current = true;
                                  save.mutate(v);
                                }
                              }}
                            >
                              Guardar
                            </Button>
                            <button
                              type="button"
                              className="min-h-11 text-sm font-semibold text-ink-2 hover:text-brand"
                              disabled={save.isPending}
                              onClick={() => {
                                if (save.isError && save.variables?.id === v.id) save.reset();
                                discard(v.id);
                              }}
                            >
                              Descartar
                            </button>
                          </>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}
      {!draftsOnly && (
        <Pagination
          label="inventario"
          busy={q.isPending}
          page={page}
          more={(page + 1) * perStockPage < total}
          change={(n) => moveCatalogPage(top.current, () => setPage(n))}
        />
      )}
    </>
  );
}
