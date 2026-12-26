'use client';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ListFilter, RefreshCw, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  Button,
  Card,
  Dialog,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  Table,
  Td,
} from '@/components/ui';
import { Pagination } from '@/components/Pagination';

import { useAuth } from '@/lib/auth';
import { koraForActor, run } from '@/lib/kora';
import { useListQuery } from '@/lib/panel-filters';
import { nameFilter, moveCatalogPage } from '@/lib/product-filters';
import {
  actorLabel,
  auditAction,
  auditActions,
  auditChanges,
  auditDay,
  auditEntity,
  auditSections,
  actionFilter,
} from '@/lib/audit-view';
import './audit.css';

type Entry = {
  id: number;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  created_at: string;
};
type Item = Entry & { person: string };
const size = 25;
const emptyFilters = { entity: '', text: '', from: '', to: '' };
const categories = auditSections
  .map(([title, ...keys]) => ({ title, keys }))
  .sort((a, b) => a.title.localeCompare(b.title, 'es'));
const shortDate = new Intl.DateTimeFormat('es-VE', {
  timeZone: 'America/Caracas',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const shortHour = new Intl.DateTimeFormat('es-VE', {
  timeZone: 'America/Caracas',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const exactTime = (date: string) =>
  new Intl.DateTimeFormat('es-VE', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(date));

export default function AuditPage() {
  const { userId } = useAuth();
  return userId ? <Activity key={userId} userId={userId} /> : <Loading />;
}
function Activity({ userId }: { userId: string }) {
  const [filters, setFilters] = useState(emptyFilters);
  const [dates, setDates] = useState(false);
  const [open, setOpen] = useState<Item | null>(null);
  const [anchors, setAnchors] = useState<number[]>([]);
  const anchor = anchors.at(-1);
  const top = useRef<HTMLDivElement>(null);
  const { entity, text, from, to } = filters;
  const rangeError = !!from && !!to && from > to;
  const term = useListQuery(text);
  const action = actionFilter(term);
  const filter = (patch: Partial<typeof emptyFilters>) => {
    setAnchors([]);
    setFilters((x) => ({ ...x, ...patch }));
  };
  const q = useQuery({
    queryKey: ['audit', userId, entity, action, from, to, anchor ?? null],
    enabled: !rangeError,
    queryFn: async ({ signal }) => {
      const actor = await koraForActor(userId);
      // Keep the detail body out of the main list, including on failed queries.
      let read = actor.client
        .from('audit_log')
        .select('id, actor_id, actor_role, action, entity, entity_id, created_at')
        .order('id', { ascending: false })
        .limit(size + 1);
      if (anchor !== undefined) read = read.lt('id', anchor);
      const section = categories.find((c) => c.title === entity);
      if (section) read = read.in('entity', section.keys);
      if (action) read = read.ilike('action', nameFilter(action));
      const min = auditDay(from),
        max = auditDay(to, true);
      if (min) read = read.gte('created_at', min);
      if (max) read = read.lt('created_at', max);
      const list = await run<Entry[]>(read.abortSignal(signal));
      const rows = list.slice(0, size);
      const ids = [...new Set(rows.flatMap((r) => (r.actor_id ? [r.actor_id] : [])))];
      const names = new Map<string, string>();
      if (ids.length) {
        const { data } = await actor.client.from('profiles').select('id,full_name').in('id', ids).abortSignal(signal);
        for (const p of data ?? []) if (p.full_name) names.set(p.id, p.full_name);
      }
      await actor.assertCurrent();
      return {
        rows: rows.map((r) => ({
          ...r,
          person: (r.actor_id && names.get(r.actor_id)) || actorLabel(r.actor_role, !!r.actor_id),
        })),
        more: list.length > size,
      };
    },
  });
  const filtered = Object.values(filters).some(Boolean);
  function jump(page: number) {
    const last = q.data?.rows.at(-1);
    if (page > anchors.length && !last) return;
    moveCatalogPage(top.current, () =>
      setAnchors(page < anchors.length ? anchors.slice(0, page) : [...anchors, last!.id]),
    );
  }
  return (
    <>
      <PageHeader
        eyebrow="Plataforma"
        title="Auditoría"
        description="Consulta quién hizo cada cambio y cuándo ocurrió."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            disabled={q.isFetching || rangeError}
            onClick={() => {
              if (anchors.length) setAnchors([]);
              else void q.refetch();
            }}
          >
            Actualizar
          </Button>
        }
      />
      <div ref={top} tabIndex={-1} className="audit-top">
        <div className="audit-find">
          <Select value={entity} aria-label="Área" onChange={(e) => filter({ entity: e.target.value })}>
            <option value="">Todas las áreas</option>
            {categories.map((c) => (
              <option key={c.title} value={c.title}>
                {c.title}
              </option>
            ))}
          </Select>
          <div className="relative">
            <Search
              size={16}
              aria-hidden
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none"
            />
            <Input
              aria-label="Acción"
              placeholder="Busca una acción"
              type="search"
              list="audit-actions"
              className="pl-10!"
              value={text}
              onChange={(e) => filter({ text: e.target.value })}
            />
            <datalist id="audit-actions">
              {Object.values(auditActions)
                .sort()
                .map((a) => (
                  <option key={a} value={a} />
                ))}
            </datalist>
          </div>
          <Button
            variant="secondary"
            icon={ListFilter}
            aria-expanded={dates}
            aria-controls="audit-days"
            onClick={() => setDates(!dates)}
          >
            {from || to ? 'Fechas elegidas' : 'Fechas'}
            <ChevronDown size={16} />
          </Button>
          {filtered && (
            <Button variant="ghost" onClick={() => filter(emptyFilters)}>
              Limpiar filtros
            </Button>
          )}
        </div>
        <div id="audit-days" hidden={!dates} className="audit-dates">
          <Field label="Desde">
            <Input type="date" value={from} max={to || undefined} onChange={(e) => filter({ from: e.target.value })} />
          </Field>
          <Field label="Hasta" error={rangeError ? 'Elige la misma fecha o una posterior.' : null}>
            <Input type="date" value={to} min={from || undefined} onChange={(e) => filter({ to: e.target.value })} />
          </Field>
          <span>Hora de Venezuela</span>
        </div>
      </div>
      {!rangeError && (
        <Card padded={false}>
          {q.isPending ? (
            <Loading />
          ) : q.isError ? (
            <ErrorBox error={q.error} onRetry={() => q.refetch()} />
          ) : !q.data.rows.length ? (
            <Empty
              title={filtered ? 'Sin coincidencias' : 'Sin actividad'}
              body={filtered ? 'Prueba otra acción o quita los filtros.' : undefined}
              action={
                filtered ? (
                  <Button variant="secondary" onClick={() => filter(emptyFilters)}>
                    Ver toda la actividad
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <Table className="audit-list" head={['Cambio', 'Fecha', 'Responsable', 'Detalle']}>
              {q.data.rows.map((row) => (
                <tr key={row.id}>
                  <Td>
                    <strong>{auditAction(row.action)}</strong>
                    <span className="block text-ink-2 font-normal text-[13px]">{auditEntity(row.entity)}</span>
                  </Td>
                  <Td>
                    <time dateTime={row.created_at}>
                      {shortDate.format(new Date(row.created_at))}
                      <span className="block text-[13px] text-ink-2">{shortHour.format(new Date(row.created_at))}</span>
                    </time>
                  </Td>
                  <Td>{row.person}</Td>
                  <Td>
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label={'Ver detalle del registro ' + row.id}
                      onClick={(e) => {
                        e.currentTarget.focus({ preventScroll: true });
                        setOpen(row);
                      }}
                    >
                      Ver detalle
                    </Button>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}
      {!rangeError && (
        <Pagination label="auditoría" page={anchors.length} more={!!q.data?.more} busy={q.isFetching} change={jump} />
      )}
      {open && <ActivityDetail key={open.id} row={open} userId={userId} onClose={() => setOpen(null)} />}
    </>
  );
}
function ActivityDetail({ row, userId, onClose }: { row: Item; userId: string; onClose: () => void }) {
  const q = useQuery({
    queryKey: ['audit-entry', userId, row.id],
    gcTime: 0,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const bound = await koraForActor(userId);
      const result = await run<(Pick<Entry, 'id' | 'entity' | 'action' | 'created_at'> & { data: unknown }) | null>(
        bound.client
          .from('audit_log')
          .select('id,entity,action,created_at,data')
          .eq('id', row.id)
          .abortSignal(signal)
          .maybeSingle(),
      );
      await bound.assertCurrent();
      if (
        !result ||
        result.id !== row.id ||
        result.entity !== row.entity ||
        result.action !== row.action ||
        result.created_at !== row.created_at
      )
        throw new Error('Este registro no está disponible.');
      return auditChanges(result.data);
    },
  });
  return (
    <Dialog
      open
      onClose={onClose}
      title={'Registro ' + row.id}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Listo
        </Button>
      }
    >
      <div className="audit-record">
        <strong>
          {auditAction(row.action)} · {auditEntity(row.entity)}
        </strong>
        <p>{exactTime(row.created_at)}</p>
        <p>{row.person}</p>
        {row.entity_id && (
          <div className="audit-ref">
            <span>Referencia</span>
            <code>{row.entity_id}</code>
          </div>
        )}
        <h3>Detalle del cambio</h3>
        {q.isPending ? (
          <Loading rows={2} />
        ) : q.isError ? (
          <ErrorBox error={q.error} onRetry={() => q.refetch()} />
        ) : q.data.length ? (
          <>
            <dl>
              {q.data.map((line, i) => (
                <div key={i}>
                  <dt>{line.label}</dt>
                  <dd>
                    {line.before !== undefined && <span>Antes · {line.before}</span>}
                    {line.after}
                  </dd>
                </div>
              ))}
            </dl>
            {q.data.some((l) => l.hidden) && (
              <p>Los datos privados y comentarios internos se ocultan en este resumen.</p>
            )}
          </>
        ) : (
          <p>Sin cambios adicionales registrados.</p>
        )}
        <details>
          <summary>Identificadores técnicos</summary>
          <code>
            {row.entity} · {row.action}
          </code>
        </details>
      </div>
    </Dialog>
  );
}
