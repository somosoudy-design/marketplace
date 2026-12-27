'use client';
import { CLAIM_REASON_LABEL, CLAIM_STATUS_LABEL } from '@kora/core';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { UgcActorChangedError, type Claim } from '@kora/api';
import { useUgc } from '@/lib/ugc';
import { useAuth } from '@/lib/auth';
import { activeClaims, claimLookup, closedClaims } from '@/lib/claim-inbox';
import { useListQuery, usePanelTab } from '@/lib/panel-filters';
import { ClaimReportsBoard } from './ClaimSafety';
import { ClaimDialog } from './ClaimDialog';
import { Pagination } from './Pagination';
import { Badge, Button, Card, Empty, ErrorBox, Input, Loading, Select, Tabs } from './ui';
import { ago, claimTone } from '@/lib/format';
import { koraForActor, run } from '@/lib/kora';

export type ClaimRow = Pick<
  Claim,
  | 'id'
  | 'number'
  | 'buyer_id'
  | 'order_id'
  | 'fulfillment_id'
  | 'store_id'
  | 'reason'
  | 'status'
  | 'created_at'
  | 'updated_at'
> & { orders: { number: string } | null };
type BoardProps = { role: 'admin' | 'seller'; storeId?: string; storeName?: (id: string) => string };
const pageSize = 25;

export function ClaimsBoard(props: BoardProps) {
  const { userId } = useAuth();
  return <ClaimsForActor key={`${userId}:${props.role}:${props.storeId ?? ''}`} {...props} />;
}
function ClaimsForActor({ role, storeId, storeName }: BoardProps) {
  const ugc = useUgc();
  const [tab, setTab] = usePanelTab(['open', 'closed'] as const);
  const group = tab === 'open' ? activeClaims : closedClaims;
  const showPending = role === 'seller' && tab === 'open';
  const [status, setStatus] = usePanelTab<Claim['status'] | '' | 'pendientes'>(
    ['', ...group, ...(showPending ? ['pendientes' as const] : [])],
    'estado',
  );
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [opened, setOpened] = useState<ClaimRow | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const settled = useListQuery(search);
  const typing = settled !== search.trim();
  const { term, byOrder, invalid } = claimLookup(settled);
  const q = useQuery({
    queryKey: ['claims', ugc.actorId, role, storeId, tab, status, page, byOrder, term, ugc.ownerRevision],
    enabled: ugc.actorReady && !!ugc.actorId && (role === 'admin' || !!storeId) && !invalid && !typing,
    gcTime: 0,
    queryFn: async () => {
      const bound = await koraForActor(ugc.actorId!);
      await bound.assertCurrent();
      // The inbox never downloads message text or the full claim description.
      const fields = 'id,number,order_id,fulfillment_id,store_id,buyer_id,reason,status,created_at,updated_at';
      let query = bound.client
        .from('claims')
        .select(byOrder ? fields + ',orders!inner(number)' : fields + ',orders(number)')
        .in('status', status === 'pendientes' ? ['open', 'escalated'] : status ? [status] : group)
        .order(tab === 'open' ? 'created_at' : 'updated_at', { ascending: tab === 'open' })
        .order('id');
      if (storeId) query = query.eq('store_id', storeId);
      if (term) query = query.ilike(byOrder ? 'orders.number' : 'number', '%' + term + '%');
      const rows = await run<ClaimRow[]>(query.range(page * pageSize, (page + 1) * pageSize));
      await bound.assertCurrent();
      if (!ugc.isOwnerCurrent()) throw new UgcActorChangedError();
      return rows;
    },
  });
  const rows = q.data?.slice(0, pageSize) ?? [];
  const ids = [...new Set(rows.map((c) => c.buyer_id))].sort();
  const names = useQuery({
    queryKey: ['claim-buyer-names', ugc.actorId, ids, ugc.ownerRevision],
    enabled: role === 'admin' && ugc.actorReady && !!ugc.actorId && ids.length > 0 && !invalid && !typing,
    gcTime: 0,
    queryFn: async () => {
      const bound = await koraForActor(ugc.actorId!);
      await bound.assertCurrent();
      const result = await run<Array<{ id: string; full_name: string | null }>>(
        bound.client.from('profiles').select('id,full_name').in('id', ids),
      );
      await bound.assertCurrent();
      if (!ugc.isOwnerCurrent()) throw new UgcActorChangedError();
      return Object.fromEntries(result.map((row) => [row.id, row.full_name ?? 'Cliente']));
    },
  });
  function clear() {
    setSearch('');
    setStatus('');
    setPage(0);
  }
  if (!ugc.actorReady) return <Loading />;
  const filtered = !!search.trim() || !!status;
  return (
    <>
      <div ref={top} className="scroll-mt-20">
        <Tabs
          value={tab}
          onChange={(value) => {
            setStatus('');
            setPage(0);
            setTab(value);
          }}
          items={[
            { value: 'open', label: 'Abiertos' },
            { value: 'closed', label: 'Cerrados' },
          ]}
        />
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <label className="relative min-w-0 basis-[245px] grow">
            <Search
              aria-hidden
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <Input
              type="search"
              aria-label="Buscar por reclamo o pedido"
              autoComplete="off"
              placeholder="Reclamo o pedido"
              className="pl-10!"
              maxLength={40}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <div className="min-w-0 basis-[245px] grow sm:grow-0">
            <Select
              aria-label="Estado del reclamo"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as typeof status);
                setPage(0);
              }}
            >
              <option value="">Todos los estados</option>
              {showPending && <option value="pendientes">Por atender</option>}
              {group.map((key) => (
                <option key={key} value={key}>
                  {key === 'seller_responded'
                    ? 'Con respuesta'
                    : key === 'open'
                      ? 'Sin respuesta'
                      : key === 'rejected'
                        ? 'Sin lugar'
                        : CLAIM_STATUS_LABEL[key]}
                </option>
              ))}
            </Select>
          </div>
          {filtered ? (
            <Button variant="ghost" size="sm" onClick={clear}>
              Limpiar
            </Button>
          ) : null}
        </div>
        <div aria-live="polite">
          <Card padded={false}>
            {typing ? (
              <Loading rows={2} />
            ) : invalid ? (
              <Empty
                title="Revisa el número"
                body="Por ejemplo, R-9200 o P-10038. Para buscar por pedido incluye su prefijo."
              />
            ) : q.isPending ? (
              <Loading />
            ) : q.isError ? (
              <ErrorBox error={q.error} onRetry={() => q.refetch()} />
            ) : !rows.length ? (
              <Empty
                title={
                  page
                    ? 'No quedan reclamos en esta página'
                    : filtered
                      ? 'No encontramos coincidencias'
                      : tab === 'open'
                        ? 'Sin reclamos abiertos'
                        : 'Sin reclamos cerrados'
                }
                body={
                  filtered
                    ? 'Prueba con otro número o cambia de pestaña. Para un pedido incluye su prefijo.'
                    : undefined
                }
              />
            ) : (
              <ul aria-label="Lista de reclamos" className="divide-y divide-line">
                {rows.map((c) => {
                  const focus = role === 'seller' ? c.status === 'open' : c.status === 'escalated';
                  const closed = closedClaims.includes(c.status);
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setOpened(c)}
                        className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-[16px] p-4 text-left [overflow-wrap:anywhere] transition-colors hover:bg-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none md:grid-cols-[minmax(170px,1.1fr)_minmax(120px,1fr)_minmax(132px,auto)_auto] md:gap-x-4 md:px-5"
                      >
                        <span className="flex min-w-0 flex-col gap-1">
                          <span className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-ink-3">
                            <span className="font-bold text-ink">
                              <span className="sr-only">Abrir reclamo </span>
                              {c.number}
                            </span>
                            {c.orders?.number ? <span>Pedido {c.orders.number}</span> : null}
                          </span>
                          <span className="text-[15px] font-semibold">
                            {CLAIM_REASON_LABEL[c.reason] ?? 'Otro motivo'}
                          </span>
                        </span>
                        <ChevronRight
                          size={18}
                          aria-hidden
                          className="row-span-3 text-ink-3 group-hover:text-brand md:order-last md:row-span-1"
                        />
                        <span className="flex min-w-0 flex-col gap-0.5 text-[13px] text-ink-2">
                          {storeName ? <span className="font-medium">{storeName(c.store_id)}</span> : null}
                          {role === 'admin' ? <span>{names.data?.[c.buyer_id] ?? 'Cliente'}</span> : null}
                          {role === 'seller' ? (
                            <span>
                              {closed ? 'Cierre' : 'Apertura'} {ago(closed ? c.updated_at : c.created_at)}
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 md:mt-0 md:flex-col md:items-end md:gap-1">
                          <Badge tone={claimTone[c.status]}>
                            {focus
                              ? role === 'seller'
                                ? 'Por responder'
                                : 'Escalado'
                              : c.status === 'rejected'
                                ? 'Sin lugar'
                                : CLAIM_STATUS_LABEL[c.status]}
                          </Badge>
                          {role === 'admin' ? (
                            <span className="text-xs text-ink-3">{ago(closed ? c.updated_at : c.created_at)}</span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
        {!invalid && !typing ? (
          <Pagination
            label="reclamos"
            page={page}
            more={(q.data?.length ?? 0) > pageSize}
            busy={q.isFetching}
            change={(n) => {
              setPage(n);
              top.current?.scrollIntoView({ block: 'start' });
            }}
          />
        ) : null}
      </div>
      {opened && ugc.actorReady ? (
        <ClaimDialog key={ugc.actorId + ':' + opened.id} claim={opened} role={role} onClose={() => setOpened(null)} />
      ) : null}
      {role === 'admin' ? <ClaimReportsBoard key={ugc.actorId} /> : null}
    </>
  );
}
