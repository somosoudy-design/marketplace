'use client';
import { STORE_STATUS_LABEL, publicStoreSlug } from '@kora/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Users, Search } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { usePanelTab } from '@/lib/panel-filters';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/toast';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Empty,
  ErrorBox,
  Input,
  Loading,
  Notice,
  PageHeader,
  Select,
} from '@/components/ui';
import { Pagination } from '@/components/Pagination';
import { StoreTeam } from '@/components/StoreTeam';
import { CreateStore } from '@/components/CreateStore';
import { date } from '@/lib/format';
import { koraForActor, run, storeImage } from '@/lib/kora';
import {
  normalized,
  storeSearch,
  baseCommission,
  directoryUpdates,
  readBaseRates,
  readDirectory,
  type StoreOverview as Store,
  type TeamStore,
  type StoreStatus,
} from '@/lib/store-admin';

const perPage = 25;
function StoreAvatar({ name, path }: { name: string; path: string | null }) {
  const [failed, setFailed] = useState(false);
  const src = storeImage(path);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => Array.from(x)[0])
    .join('')
    .toLocaleUpperCase('es');
  return (
    <div
      aria-hidden
      className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-sunken text-sm font-semibold text-brand"
    >
      {src && !failed ? (
        <img
          alt=""
          src={src}
          loading="lazy"
          width={44}
          height={44}
          className="size-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        initials
      )}
    </div>
  );
}
export default function StoresPage() {
  const { userId } = useAuth();
  if (!userId) return null;
  return <Directory actorId={userId} key={userId} />;
}

function Directory({ actorId: userId }: { actorId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [team, setTeam] = useState<{ store: TeamStore; email?: string } | null>(null);
  const q = useQuery({ queryKey: ['admin-stores', userId], queryFn: ({ signal }) => readDirectory(userId, signal) });
  const rules = useQuery({
    queryKey: ['commission-rules', userId, 'base'],
    queryFn: ({ signal }) => readBaseRates(userId, signal),
  });
  const [filter, setFilter] = usePanelTab(['all', 'pending', 'active', 'suspended'] as const);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [change, setChange] = useState<{ store: Store; status: StoreStatus; actor: string } | null>(null);
  const lock = useRef(false);
  const setStatus = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async ({ store, status, actor }: NonNullable<typeof change>) => {
      const bound = await koraForActor(actor);
      await bound.assertCurrent();
      const updated = await run<{ id: string; status: string } | null>(
        bound.client
          .from('stores')
          .update({ status })
          .eq('id', store.id)
          .eq('status', store.status)
          .eq('updated_at', store.updated_at)
          .select('id,status')
          .maybeSingle(),
      );
      await bound.assertCurrent();
      if (updated?.id !== store.id || updated.status !== status)
        throw new Error('Vuelve a consultar el estado de la tienda.');
    },
    onSuccess: () => {
      toast.ok('Estado de la tienda actualizado');
      setChange(null);
      for (const key of directoryUpdates) void qc.invalidateQueries({ queryKey: [key] });
    },
    onError: () => {
      void q.refetch();
    },
    onSettled: () => {
      lock.current = false;
    },
  });

  const closeChange = () => {
    if (lock.current) return;
    setChange(null);
    setStatus.reset();
  };
  const term = storeSearch(query);
  const results = (q.data ?? []).filter(
    (s) =>
      (filter === 'all' || s.status === filter) &&
      [s.name, s.slug, publicStoreSlug(s)].some((x) => normalized(x).includes(term)),
  );
  const current = Math.min(page, Math.max(0, Math.ceil(results.length / perPage) - 1));
  const visible = results.slice(current * perPage, (current + 1) * perPage);
  const showAll = (text = '') => {
    setPage(0);
    setFilter('all');
    setQuery(text);
  };
  return (
    <>
      <PageHeader
        eyebrow="Plataforma"
        title="Tiendas y vendedores"
        actions={
          <Button icon={Plus} onClick={() => setCreating(true)}>
            Nueva tienda
          </Button>
        }
      />
      <div
        id="stores-filter"
        className="mb-3 grid scroll-mt-24 grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_220px]"
      >
        <div className="relative min-w-0">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3"
          />
          <Input
            aria-label="Buscar tienda"
            placeholder="Nombre o enlace de tienda"
            type="search"
            autoComplete="off"
            className="pl-10"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <Select
          aria-label="Filtrar tiendas por estado"
          value={filter}
          className="w-auto"
          onChange={(e) => {
            setPage(0);
            setFilter(e.target.value as typeof filter);
          }}
        >
          <option value="all">Todas las tiendas</option>
          <option value="pending">Pendientes</option>
          <option value="active">Activas</option>
          <option value="suspended">Suspendidas</option>
        </Select>
      </div>
      {q.isSuccess && results.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span role="status" className="text-[13px] text-ink-3">
            {results.length === 1 ? '1 tienda' : results.length + ' tiendas'}
          </span>
          {(filter !== 'all' || query) && (
            <Button variant="ghost" size="sm" onClick={() => showAll()}>
              Borrar filtros
            </Button>
          )}
        </div>
      )}
      {rules.isError && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-ink-2">
          No pudimos consultar las comisiones.
          <Button size="sm" variant="secondary" onClick={() => rules.refetch()}>
            Reintentar
          </Button>
        </div>
      )}
      <div tabIndex={-1} id="store-list">
        <Card padded={false}>
          {q.isPending ? (
            <Loading />
          ) : q.isError ? (
            <ErrorBox error={q.error} onRetry={() => q.refetch()} />
          ) : !q.data.length ? (
            <Empty title="No hay tiendas" />
          ) : !visible.length ? (
            <Empty
              title={filter === 'pending' && !query ? 'No hay tiendas pendientes' : 'Sin coincidencias'}
              action={
                <Button variant="secondary" onClick={() => showAll()}>
                  Ver todas las tiendas
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {visible.map((s) => {
                const teamSize = s.store_members?.[0]?.count ?? 0;
                const count = s.products?.[0]?.count;
                const teamText = 'Equipo (' + teamSize + ')';
                const commission =
                  baseCommission(s, rules.isSuccess ? rules.data : undefined) ??
                  (rules.isPending ? 'Consultando…' : 'Sin datos');
                const direct = publicStoreSlug(s);
                return (
                  <li
                    key={s.id}
                    className="grid min-w-0 items-center gap-3 px-4 py-4 text-sm md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:px-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,.85fr)_minmax(315px,1fr)]"
                  >
                    <div className="flex min-w-0 items-center gap-3 wrap-anywhere">
                      <StoreAvatar key={s.logo_path} name={s.name} path={s.logo_path} />
                      <div className="min-w-0">
                        <Link
                          href={'/admin/tiendas/perfil?id=' + encodeURIComponent(s.id)}
                          prefetch={false}
                          className="text-[15px] font-semibold text-brand hover:underline"
                          aria-label={'Configurar tienda ' + s.name}
                        >
                          {s.name}
                        </Link>
                        {s.is_demo && (
                          <Badge tone="editorial" className="ml-2">
                            Demo
                          </Badge>
                        )}
                        <p className="text-[13px] text-ink-2">/tienda/{direct}</p>
                        <p className="mt-0.5 text-xs text-ink-3">
                          {s.kind === 'platform' ? 'Propia' : 'Vendedor'} · Alta el {date(s.created_at)}
                        </p>
                      </div>
                    </div>
                    <dl className="grid min-w-0 grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] gap-2 text-[13px] wrap-anywhere">
                      <div>
                        <dt className="text-ink-3">Productos</dt>
                        <dd className="font-semibold">{count ?? 'Sin datos'}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-3">Comisión base</dt>
                        <dd className="font-semibold">{commission}</dd>
                      </div>
                    </dl>
                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(135px,1.12fr)] gap-2 md:col-span-2 md:grid-cols-[142px_154px] md:justify-end xl:col-auto">
                      <Button
                        className="min-w-0 gap-1! px-1! sm:gap-2!"
                        size="sm"
                        variant="secondary"
                        icon={Users}
                        aria-label={teamText + ' · Equipo de ' + s.name}
                        onClick={() => setTeam({ store: s })}
                      >
                        {teamText}
                      </Button>
                      <Select
                        aria-label={'Estado de ' + s.name}
                        value={s.status}
                        disabled={setStatus.isPending || q.isFetching}
                        onChange={(e) => {
                          const status = e.target.value as StoreStatus;
                          if (status !== s.status) setChange({ store: s, status, actor: userId });
                        }}
                        className={
                          'min-w-0 px-2! font-semibold ' +
                          (s.status === 'active'
                            ? 'text-success!'
                            : s.status === 'suspended'
                              ? 'text-danger!'
                              : 'text-ink!')
                        }
                      >
                        <option value="pending">Pendiente</option>
                        <option value="active">Activa</option>
                        <option value="suspended">Suspendida</option>
                      </Select>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
      <Pagination
        page={current}
        more={(current + 1) * perPage < results.length}
        label="tiendas"
        busy={q.isFetching}
        change={(p) => {
          setPage(p);
          document.getElementById('stores-filter')?.scrollIntoView({ block: 'start' });
          document.getElementById('store-list')?.focus({ preventScroll: true });
        }}
      />
      {change && (
        <Dialog
          open
          title="Confirmar estado de tienda"
          busy={setStatus.isPending}
          onClose={closeChange}
          footer={
            <>
              <Button type="button" variant="secondary" disabled={setStatus.isPending} onClick={closeChange}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant={change.status === 'active' ? 'primary' : 'danger'}
                loading={setStatus.isPending}
                disabled={setStatus.isError || change.actor !== userId}
                onClick={() => {
                  if (lock.current || change.actor !== userId) return;
                  lock.current = true;
                  setStatus.mutate(change);
                }}
              >
                {change.status === 'active'
                  ? 'Activar tienda'
                  : change.status === 'suspended'
                    ? 'Suspender tienda'
                    : 'Dejar pendiente'}
              </Button>
            </>
          }
        >
          <p className="font-display text-xl wrap-anywhere">{change.store.name}</p>
          <p className="mt-1 text-sm text-ink-2 wrap-anywhere">mayami.app/tienda/{publicStoreSlug(change.store)}</p>
          <p className="my-4 text-sm">
            De <b>{STORE_STATUS_LABEL[change.store.status]}</b> a <b>{STORE_STATUS_LABEL[change.status]}</b>
          </p>
          {setStatus.isError || change.actor !== userId ? (
            <Notice tone="danger">
              No pudimos confirmar el cambio. Cierra esta ventana y revisa el estado actual antes de intentarlo de
              nuevo.
            </Notice>
          ) : (
            <Notice tone={change.status === 'active' ? 'info' : 'warning'}>
              {change.status === 'active'
                ? 'Sus productos aprobados podrán aparecer en la tienda pública.'
                : change.status === 'suspended'
                  ? 'El catálogo dejará de estar visible para los compradores. Se conservan los pedidos y saldos.'
                  : 'La tienda quedará pendiente de aprobación. Sus productos deberán esperar a que esté activa.'}
            </Notice>
          )}
        </Dialog>
      )}

      {creating && (
        <CreateStore
          onClose={() => setCreating(false)}
          showStore={(slug) => {
            setCreating(false);
            showAll(slug);
          }}
          showTeam={(store, email) => {
            setCreating(false);
            showAll(store.slug);
            setTeam({ store, email });
          }}
        />
      )}
      {team && <StoreTeam store={team.store} initialEmail={team.email} onClose={() => setTeam(null)} />}
    </>
  );
}
