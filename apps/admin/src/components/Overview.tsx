'use client';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ChevronRight, RefreshCw, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { koraForActor } from '@/lib/kora';
import { dateTime, money } from '@/lib/format';
import { Button, Notice, PageHeader } from './ui';
import './overview.css';

type Read<T> = (actor: Awaited<ReturnType<typeof koraForActor>>, signal: AbortSignal) => Promise<T>;
export function useOverview<T>(name: string, read: Read<T>, storeId?: string) {
  const { userId } = useAuth();
  return useQuery({
    queryKey: storeId ? [name, storeId, userId] : [name, userId],
    enabled: !!userId,
    refetchInterval: storeId ? false : 60_000,
    retry: false,
    networkMode: 'always',
    queryFn: async ({ signal }) => {
      const actor = await koraForActor(userId!);
      signal.throwIfAborted();
      const data = await read(actor, signal);
      await actor.assertCurrent();
      signal.throwIfAborted();
      return data;
    },
  });
}
type HeaderProps = {
  eyebrow: string;
  title: string;
  fetching: boolean;
  updated: number;
  refresh: () => void;
  children?: ReactNode;
};
export function OverviewHeader({ eyebrow, title, fetching, updated, refresh, children }: HeaderProps) {
  return (
    <div className="overview-head">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={
          <span role="status">
            {fetching
              ? 'Actualizando…'
              : updated
                ? 'Actualizado · ' + dateTime(new Date(updated).toISOString())
                : 'Resumen sin confirmar'}
          </span>
        }
        actions={
          <>
            {children}
            <Button
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              disabled={fetching}
              aria-label="Actualizar"
              title="Actualizar"
              onClick={refresh}
            >
              <span className="overview-refresh-text">Actualizar</span>
            </Button>
          </>
        }
      />
    </div>
  );
}
export function Incomplete({ retry }: { retry: () => void }) {
  return (
    <div className="mb-4">
      <Notice tone="warning" title="Faltan datos del resumen">
        Las cifras con una raya siguen sin confirmar.{' '}
        <button type="button" className="font-bold min-h-11 underline" onClick={retry}>
          Volver a consultar
        </button>
      </Notice>
    </div>
  );
}
export type WorkItem = {
  title: string;
  count: number | null;
  href: string;
  icon?: LucideIcon;
  urgent?: boolean;
  note?: string;
};
export function WorkList({
  title,
  items,
  prioritize = false,
  children,
}: {
  title: string;
  items: WorkItem[];
  prioritize?: boolean;
  children?: ReactNode;
}) {
  const score = (a: WorkItem) => (a.urgent ? 3 : a.count === null ? 2 : a.count ? 1 : 0);
  const rows = prioritize ? [...items].sort((a, b) => score(b) - score(a)) : items;
  return (
    <section className="overview-work">
      <div className="overview-label">
        <h2>{title}</h2>
        {children}
      </div>
      <ul>
        {rows.map(({ href, title, icon: Icon, urgent, count, note }) => (
          <li key={href}>
            <Link href={href} prefetch={false} data-tone={urgent ? 'urgent' : count === 0 ? 'quiet' : 'normal'}>
              {Icon && (
                <span className="overview-symbol">
                  <Icon size={17} aria-hidden />
                </span>
              )}
              <span className="overview-name">
                {title}
                {note && <small>{note}</small>}
              </span>
              <span className="overview-number">
                {count?.toLocaleString('es-VE') ?? (
                  <>
                    <span aria-hidden>—</span>
                    <span className="sr-only">Sin confirmar</span>
                  </>
                )}
              </span>
              <ChevronRight size={15} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
export function Figure({
  label,
  value,
  href,
  note,
}: {
  label: string;
  value: string | number | null;
  href?: string;
  note?: ReactNode;
}) {
  const inner = (
    <>
      <span className="overview-metric-label">
        {label}
        {href && <ChevronRight size={15} aria-hidden />}
      </span>
      <strong className="overview-amount" data-long={String(value).length > 13 || undefined}>
        {typeof value === 'number' ? value.toLocaleString('es-VE') : (value ?? '—')}
      </strong>
      {note && <small>{note}</small>}
    </>
  );
  return href ? (
    <Link href={href} prefetch={false} className="overview-figure">
      {inner}
    </Link>
  ) : (
    <div className="overview-figure">{inner}</div>
  );
}
type SalesProps = { sales: number | null; units?: number | null; collected?: number | null };
export function LastMonth({ sales, units, collected }: SalesProps) {
  const seller = units !== undefined;
  const inner = (
    <>
      <h2>Últimos 30 días {seller && <ChevronRight size={17} aria-hidden />}</h2>
      <div className="overview-month">
        <Figure label="Ventas" value={money(sales, 'USD')} />
        {seller ? (
          <Figure label="Unidades vendidas" value={units} />
        ) : (
          <Figure label="Cobrado" value={money(collected, 'USD')} />
        )}
      </div>
    </>
  );
  return seller ? (
    <Link className="overview-hero" prefetch={false} href="/vendedor/ventas">
      {inner}
    </Link>
  ) : (
    <section className="overview-hero">{inner}</section>
  );
}
