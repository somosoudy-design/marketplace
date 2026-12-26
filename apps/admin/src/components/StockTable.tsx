'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useToast } from './toast';
import { Badge, Button, Card, Empty, ErrorBox, Input, Loading, Table, Tabs, Td } from './ui';
import { money } from '@/lib/format';
import { useStoresIndex } from '@/lib/hooks';
import { db, koraForActor, run } from '@/lib/kora';
import { useAuth } from '@/lib/auth';
import { stockInput } from '@/lib/stock-input';

type V = { id: string; sku: string | null; title: string | null; price_usd: string; stock: number | null; active: boolean; products: { id: string; title: string; store_id: string; availability: string; moderation_status: string } };

export function StockTable({ storeId, admin }: { storeId?: string; admin?: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  const stores = useStoresIndex();
  const [tab, setTab] = useState<'low' | 'all'>('low');
  const { userId } = useAuth();
  const sending = useRef(false);
  const [draft, setDraft] = useState<Record<string, { text: string; before: number | null }>>({});
  function discard(id: string) {
    setDraft(({ [id]: _drop, ...rest }) => rest);
  }
  const q = useQuery({
    queryKey: ['stock', storeId, tab],
    queryFn: () => {
      let r = db('product_variants').select('id, sku, title, price_usd, stock, active, products!inner(id, title, store_id, availability, moderation_status)').not('stock', 'is', null);
      if (storeId) r = r.eq('products.store_id', storeId);
      if (tab === 'low') r = r.lte('stock', 3);
      return run<V[]>(r.order('stock').limit(500));
    },
  });
  const save = useMutation({
    mutationFn: async (v: V) => {
      const edit = draft[v.id];
      const next = stockInput(edit?.text ?? '');
      if (!edit || edit.before == null || next == null) throw new Error('Escribe una cantidad válida.');
      if (!userId) throw new Error('Vuelve a entrar para actualizar el inventario.');
      const actor = await koraForActor(userId);
      // A sale or a concurrent edit must not be overwritten by an old draft.
      const updated = await run<{id: string; stock: number} | null>(actor.client.from('product_variants')
        .update({ stock: next }).eq('id', v.id).eq('stock', edit.before).select('id,stock').maybeSingle());
      await actor.assertCurrent();
      if (!updated || updated.id !== v.id || updated.stock !== next) {
        throw new Error('No se guardó el cambio. Revisa las existencias actuales antes de volver a editar.');
      }
    },
    onSuccess: (_, v) => {
      toast.ok('Inventario actualizado');
      discard(v.id);
      void qc.invalidateQueries({ queryKey: ['seller-products'] });
      void qc.invalidateQueries({ queryKey: ['seller-dashboard'] });
      void qc.invalidateQueries({ queryKey: ['admin-products'] });
    },
    onSettled: async () => {
      try { await qc.invalidateQueries({ queryKey: ['stock'] }); }
      finally { sending.current = false; }
    },
  });
  return (
    <>
      <Tabs value={tab} onChange={setTab} items={[{ value: 'low', label: 'Bajo o agotado' }, { value: 'all', label: 'Todo el inventario' }]} />
      <Card padded={false}>
        {q.isPending ? <Loading /> : q.isError ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !q.data.length ? <Empty title={tab === 'low' ? 'Nada con poco inventario' : 'Sin variantes con inventario controlado'} /> : (
          <Table head={['Producto', ...(admin ? ['Tienda'] : []), 'Variante', 'Precio', 'Inventario', '']}>
            {q.data.map((v) => {
              const edit = draft[v.id];
              const invalid = !!edit && stockInput(edit.text) == null;
              const changed = !!edit && edit.before !== v.stock;
              const message = changed ? 'Ahora hay ' + v.stock + '. Descarta el cambio para volver a editar.'
                : invalid ? 'Escribe un número entero. Usa 0 si se agotó.' : null;
              return <tr key={v.id}>
                <Td className="font-semibold">{v.products.title}</Td>
                {admin ? <Td>{stores.name(v.products.store_id)}</Td> : null}
                <Td className="text-ink-2">{v.title ?? 'Única'}{v.sku ? <span className="block font-mono text-[12px] text-ink-3">{v.sku}</span> : null}</Td>
                <Td className="tabular">{money(v.price_usd, 'USD')}</Td>
                <Td>
                  <div className="flex flex-col items-start gap-1 min-[500px]:flex-row min-[500px]:items-center min-[500px]:gap-2">
                    <Input aria-label={`Inventario de ${v.products.title}${v.title ? ', ' + v.title : ''}`} type="number" min={0} step={1}
                      inputMode="numeric" aria-invalid={!!message} aria-describedby={message ? 'stock-' + v.id : undefined}
                      className="min-h-11 w-24 min-w-24 max-w-24 shrink-0" value={edit?.text ?? String(v.stock ?? '')}
                      readOnly={changed || (save.isPending && save.variables?.id === v.id)}
                      onChange={e => {
                        const text = e.target.value;
                        if (save.isError && save.variables?.id === v.id) save.reset();
                        if (text === String(v.stock)) discard(v.id);
                        else setDraft(d => ({ ...d, [v.id]: { text, before: d[v.id]?.before ?? v.stock } }));
                      }} />
                    {v.stock === 0 ? <Badge tone="danger">Agotado</Badge> : (v.stock ?? 0) <= 3 ? <Badge tone="warning">Bajo</Badge> : null}
                  </div>
                  {edit && save.isError && save.variables?.id === v.id &&
                    <p role="alert" className="mt-2 max-w-52 text-xs font-semibold text-danger">{save.error.message}</p>}
                  {message && <p id={'stock-' + v.id} className="mt-1 max-w-52 text-xs text-danger">{message}</p>}
                </Td>
                <Td className="text-right">
                  <div className="ml-auto flex w-24 flex-col items-stretch justify-end">
                    {edit && <>
                      <Button type="button" size="sm" disabled={!!message || save.isPending}
                        loading={save.isPending && save.variables?.id === v.id}
                        onClick={() => { if (!sending.current) { sending.current = true; save.mutate(v); } }}>Guardar</Button>
                      <button type="button" className="min-h-11 text-sm font-semibold text-ink-2 hover:text-brand"
                        disabled={save.isPending} onClick={() => { if (save.isError && save.variables?.id === v.id) save.reset(); discard(v.id); }}>Descartar</button>
                    </>}
                  </div>
                </Td>
              </tr>;
            })}
          </Table>
        )}
      </Card>
    </>
  );
}

