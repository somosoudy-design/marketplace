'use client';
import { useQuery } from '@tanstack/react-query';
import { Search, Store, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { ReviewAccess, ReviewClosure } from '@/components/AccountReview';
import { Pagination } from '@/components/Pagination';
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
  Tabs,
} from '@/components/ui';
import { usePanelTab, useListQuery } from '@/lib/panel-filters';
import { useAuth } from '@/lib/auth';
import { closureLabel, closureMessage, type ClosureResult } from '@/lib/account-closure';
import { accounts, accountName, pageSize, accountLimit, type PanelAccount, type Deletion } from '@/lib/account-review';
import { ago, date, dateTime } from '@/lib/format';
import { useProfiles } from '@/lib/hooks';
import { db, rpc, run } from '@/lib/kora';

function topOfList() {
  document.getElementById('account-filter')?.scrollIntoView({ block: 'start' });
  document.getElementById('account-list')?.focus({ preventScroll: true });
}

export default function UsersPage() {
  const { userId } = useAuth();
  const [tab, setTab] = usePanelTab(['users', 'deletions'] as const);
  return (
    <>
      <PageHeader eyebrow="Plataforma" title="Usuarios" />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'users', label: 'Cuentas' },
          { value: 'deletions', label: 'Solicitudes de eliminación' },
        ]}
      />
      {userId ? tab === 'users' ? <Users key={userId} /> : <Deletions key={userId} /> : null}
    </>
  );
}

function Users() {
  const { isSuperadmin, userId } = useAuth();
  const [target, setTarget] = useState<PanelAccount | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const term = useListQuery(query);
  const updating = term !== query.trim();
  const q = useQuery({ queryKey: ['admin-users', userId, term], queryFn: () => accounts(term), enabled: !updating });
  const all = q.data ?? [];
  const visible = all.slice(page * pageSize, (page + 1) * pageSize);
  const search = (s: string) => {
    setQuery(s);
    setPage(0);
  };
  return (
    <>
      <div id="account-filter" className="mb-3 flex scroll-mt-24 flex-wrap items-center gap-2">
        <div className="relative w-full max-w-md">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3"
          />
          <Input
            type="search"
            autoComplete="off"
            spellCheck={false}
            maxLength={254}
            aria-label="Buscar usuarios"
            placeholder="Correo, nombre o ID"
            value={query}
            onChange={(e) => search(e.target.value)}
            className="pl-10"
          />
        </div>
        {q.isSuccess && !updating && all.length > 0 ? (
          <p className="text-[13px] text-ink-3" role="status">
            {all.length === accountLimit
              ? term
                ? 'Primeras 200 coincidencias. Afina la búsqueda.'
                : '200 cuentas recientes. Busca para ver las anteriores.'
              : all.length === 1
                ? '1 cuenta'
                : all.length + ' cuentas'}
          </p>
        ) : null}
      </div>
      {!isSuperadmin && (
        <p className="mb-3 text-[13px] text-ink-2">Solo un superadministrador puede cambiar los permisos.</p>
      )}
      <div id="account-list" tabIndex={-1}>
        <Card padded={false}>
          {updating || q.isPending ? (
            <Loading />
          ) : q.isError ? (
            <ErrorBox error={q.error} onRetry={() => q.refetch()} />
          ) : !visible.length ? (
            <Empty
              title={term ? 'No encontramos esa cuenta' : 'Sin cuentas en esta página'}
              body={term ? 'Prueba el correo o el identificador completo.' : undefined}
              action={
                term || page ? (
                  <Button variant="secondary" onClick={() => search('')}>
                    Ver cuentas recientes
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {visible.map((u) => {
                const grant = !u.roles.includes('admin');
                const superadmin = u.roles.includes('superadmin');
                const self = u.id === userId;
                const elevated = superadmin || !grant;
                return (
                  <li
                    key={u.id}
                    className="grid min-w-0 gap-3 px-4 py-4 wrap-anywhere md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-center lg:px-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_194px]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[15px] font-semibold">{accountName(u)}</p>
                        {self && <Badge>Tu cuenta</Badge>}
                        {u.blocked && <Badge tone="danger">Bloqueada</Badge>}
                        {elevated && (
                          <Badge tone={superadmin ? 'editorial' : 'brand'}>
                            <ShieldCheck size={14} aria-hidden />
                            {superadmin ? 'Superadmin' : 'Admin'}
                          </Badge>
                        )}
                      </div>
                      {u.email && u.email !== accountName(u) && (
                        <p className="mt-0.5 text-[13px] text-ink-2">{u.email}</p>
                      )}
                      {!u.email && <p className="mt-0.5 text-xs text-ink-3">{u.id}</p>}
                      <details className="mt-1 text-xs text-ink-3">
                        <summary className="w-fit cursor-pointer py-1.5 font-medium">
                          Ver ID · Alta el {date(u.created_at)}
                        </summary>
                        <p className="mb-1 text-ink-2">ID {u.id}</p>
                      </details>
                    </div>
                    <div className="min-w-0 text-[13px] text-ink-2">
                      {u.stores.length > 0 ? (
                        <ul className="mb-1 space-y-1">
                          {u.stores.map((s) => (
                            <li key={s.id} className="flex items-start gap-1.5">
                              <Store aria-hidden size={15} className="mt-0.5 shrink-0" />
                              <span>
                                {s.name} · {s.role === 'owner' ? 'Dueño' : 'Equipo'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : !elevated ? (
                        <p className="mb-1">Cliente</p>
                      ) : null}
                      <p className="text-xs text-ink-3" title={dateTime(u.last_sign_in_at)}>
                        {u.last_sign_in_at ? 'Último acceso ' + ago(u.last_sign_in_at) : 'Sin accesos registrados'}
                      </p>
                    </div>
                    {isSuperadmin && !self && !superadmin ? (
                      <div className="flex md:col-span-2 md:justify-end xl:col-auto">
                        <Button
                          size="sm"
                          className="w-full sm:w-auto xl:w-full"
                          variant="secondary"
                          aria-label={
                            (grant ? 'Dar acceso de admin a ' : 'Retirar acceso de admin a ') + accountName(u)
                          }
                          disabled={q.isFetching}
                          onClick={() => setTarget(u)}
                        >
                          {grant ? 'Dar acceso de admin' : 'Retirar acceso de admin'}
                        </Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
      {!updating && (
        <Pagination
          page={page}
          more={all.length > (page + 1) * pageSize}
          change={(p) => {
            setPage(p);
            topOfList();
          }}
          label="cuentas"
          busy={q.isFetching}
        />
      )}
      {target && <ReviewAccess account={target} onClose={() => setTarget(null)} />}
    </>
  );
}

function Deletions() {
  const { userId } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState<Deletion | null>(null);
  const [outcome, setOutcome] = useState<ClosureResult | null>(null);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const q = useQuery({
    queryKey: ['deletion-requests', userId, filter, page],
    queryFn: async () => {
      let query = db('account_deletion_requests').select('*');
      if (filter === 'active') query = query.in('status', ['requested', 'in_review']);
      if (filter === 'done') query = query.in('status', ['completed', 'rejected']);
      return run<Deletion[]>(
        query
          .order('requested_at', { ascending: false })
          .order('id')
          .range(page * pageSize, (page + 1) * pageSize),
      );
    },
  });
  const capability = useQuery({
    queryKey: ['account-closure-capability', userId],
    queryFn: () => rpc<boolean>('account_closure_capabilities'),
    retry: false,
  });
  const rows = (q.data ?? []).slice(0, pageSize);
  const name = useProfiles(rows.map((r) => r.user_id));
  const result = (res: ClosureResult | null) => {
    if (!res) toast.ok('Solicitud rechazada');
    else if (res.state === 'completed') toast.ok(closureMessage(res.state));
    else setOutcome(res);
    setOpen(null);
  };
  return (
    <>
      <div id="account-filter" className="mb-3 flex scroll-mt-24 flex-wrap items-center gap-3">
        <Select
          aria-label="Filtrar solicitudes"
          className="max-w-sm"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
        >
          <option value="all">Todas las solicitudes</option>
          <option value="active">Por revisar</option>
          <option value="done">Procesadas</option>
        </Select>
      </div>
      {capability.isError || capability.data === false ? (
        <div className="mb-4">
          <Notice tone="info">
            El cierre verificable todavía no está disponible. Puedes revisar las solicitudes, pero la eliminación está
            deshabilitada.
          </Notice>
        </div>
      ) : null}
      {outcome && (
        <div className="mb-4">
          <Notice tone="info">{closureMessage(outcome.state)}</Notice>
        </div>
      )}
      <div id="account-list" tabIndex={-1}>
        <Card padded={false}>
          {q.isPending ? (
            <Loading />
          ) : q.isError ? (
            <ErrorBox error={q.error} onRetry={() => q.refetch()} />
          ) : !rows.length ? (
            <Empty
              title="No hay solicitudes"
              action={
                filter !== 'all' ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setFilter('all');
                      setPage(0);
                    }}
                  >
                    Ver todas
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((r) => {
                const active = ['requested', 'in_review'].includes(r.status);
                return (
                  <li
                    className="grid min-w-0 gap-3 px-4 py-4 text-sm wrap-anywhere md:grid-cols-[minmax(0,1fr)_auto] md:items-center lg:px-5"
                    key={r.id}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="font-semibold">{name(r.user_id)}</p>
                        <Badge
                          tone={
                            r.status === 'completed' && r.cleanup_state === 'completed'
                              ? 'success'
                              : r.status === 'rejected'
                                ? 'neutral'
                                : 'warning'
                          }
                        >
                          {closureLabel(r.status, r.cleanup_state)}
                        </Badge>
                      </div>
                      <p className="my-1 text-xs text-ink-3">
                        Cuenta …{r.user_id.slice(-8)} · {dateTime(r.requested_at)}
                      </p>
                      <p className="line-clamp-2 text-ink-2">{r.reason || 'Sin motivo indicado'}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={
                        (active ? 'Revisar solicitud de ' : 'Ver solicitud de ') +
                        name(r.user_id) +
                        ' · ' +
                        r.user_id.slice(-8)
                      }
                      disabled={q.isFetching}
                      onClick={() => {
                        setOutcome(null);
                        setOpen(r);
                      }}
                    >
                      {active ? 'Revisar solicitud' : 'Ver solicitud'}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
      <Pagination
        page={page}
        more={(q.data?.length ?? 0) > pageSize}
        change={(p) => {
          setPage(p);
          topOfList();
        }}
        label="solicitudes"
        busy={q.isFetching}
      />
      {open && (
        <ReviewClosure
          request={open}
          capable={capability.isSuccess && capability.data === true}
          onClose={() => setOpen(null)}
          done={result}
        />
      )}
    </>
  );
}
