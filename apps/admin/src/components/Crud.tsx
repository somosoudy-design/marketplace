'use client';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Search } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { configList, type RecordChange } from '@/lib/config-records';
import { type Form, type FieldDef, configLabel, toForm, fromForm, fieldText, sameField } from '@/lib/config-form';
import { moveCatalogPage } from '@/lib/product-filters';
import { RecordReview, type ReviewInfo, type EditLine } from './ConfigReview';
import { useLeaveForm, useUnsavedDraft } from './DraftBoundary';
import { Pagination } from './Pagination';
import { useToast } from './toast';
import {
  Button,
  Card,
  Dialog,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  Select,
  Table,
  Td,
  Textarea,
  Toggle,
  cx,
} from './ui';
export type { FieldDef } from '@/lib/config-form';
export type ColDef<T> = { label: string; render: (row: T) => ReactNode; className?: string };
type Row = Record<string, unknown>;
const pageSize = 25;
const words = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const tableNames: Record<string, string> = {
  shipping_rates: 'Tarifas',
  shipping_methods: 'Métodos de envío',
  shipping_zones: 'Zonas',
  carriers: 'Transportistas',
  pickup_points: 'Puntos de retiro',
  lead_time_rules: 'Tiempos de preparación',
  commission_rules: 'Reglas de comisión',
  installment_plans: 'Modalidades de pago',
  app_settings: 'Otros parámetros',
};
type TableProps<T extends Row> = {
  title?: ReactNode;
  table: string;
  /** primary key column (payment_methods use "code", app_settings "key") */
  idKey?: string;
  editTitle?: (row: T) => string;
  /** client-side ordering when the natural order needs joined names */
  sortRows?: (a: T, b: T) => number;
  /** values written on every insert and update (e.g. the seller's store id) */
  fixed?: Record<string, unknown>;
  /** cache key part for filtered lists (e.g. the store id) */
  scope?: string;
  select: string;
  order?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- receives db(table), whose table name is dynamic
  filter?: (q: any) => any;
  columns: ColDef<T>[];
  fields: FieldDef[];
  defaults: Record<string, unknown>;
  toggleKey?: string;
  validate?: (values: Record<string, unknown>) => string | null;
  createLabel?: string;
  emptyTitle?: string;
  footer?: ReactNode;
  canCreate?: boolean;
};
export function CrudTable<T extends Row>(props: TableProps<T>) {
  const { userId } = useAuth();
  return <RecordTable key={[userId, props.table, props.scope].join('/')} {...props} />;
}
function RecordTable<T extends Row>({
  title,
  table,
  idKey = 'id',
  select,
  order = 'id',
  filter,
  columns,
  fields,
  defaults,
  toggleKey,
  validate,
  createLabel = 'Agregar',
  emptyTitle = 'Sin registros',
  footer,
  canCreate = true,
  editTitle,
  sortRows,
  fixed,
  scope,
}: TableProps<T>) {
  const { userId } = useAuth();
  const toast = useToast();
  const leave = useLeaveForm();
  const [editing, setEditing] = useState<{ row: T | null; form: Form; initial: Form } | null>(null);
  const [formError, setFormError] = useState<{ key?: string; message: string } | null>(null);
  const [review, setReview] = useState<{ info: ReviewInfo; change: RecordChange } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [locked, setLocked] = useState(false);
  const dirty = !!editing && JSON.stringify(editing.form) !== JSON.stringify(editing.initial);
  useUnsavedDraft(dirty);
  const heading = tableNames[table] ?? 'Registros';
  const list = useQuery({
    queryKey: ['crud', table, select, order, scope ?? '', userId],
    queryFn: ({ signal }) => configList<T>({ table, idKey, select, order, filter }, signal),
    enabled: !!userId,
  });
  const label = (row: T) => configLabel(row, fields, heading);
  const needle = words(query);
  const filtered = (list.data ?? []).filter(
    (r) =>
      !needle ||
      words(
        [label(r), r.code, ...fields.filter((d) => d.type !== 'json').map((d) => fieldText(d, r[d.key]))].join(' '),
      ).includes(needle),
  );
  if (sortRows) filtered.sort(sortRows);
  const shown = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const shownFields = fields.filter((d) => !d.createOnly || !editing?.row);
  const open = (row: T | null) => {
    setLocked(false);
    setFormError(null);
    const form = toForm(fields, row ?? defaults);
    setEditing({ row, form, initial: form });
  };
  const close = () => {
    if (dirty && !locked) leave(() => setEditing(null));
    else setEditing(null);
  };
  const setField = (key: string, value: Form[string]) => {
    setFormError(null);
    setEditing((prev) => (prev ? { ...prev, form: { ...prev.form, [key]: value } } : prev));
  };
  const warn = (message: string, key?: string) => {
    setFormError({ message, key });
    requestAnimationFrame(() => {
      const field = formRef.current?.querySelector<HTMLElement>(key ? '[name="' + key + '"]' : '[role=alert]');
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
    });
  };
  function prepare() {
    if (!editing || locked || review) return;
    const { row, form } = editing;
    const parsed = fromForm(fields, form, !row);
    if (parsed.error) return warn(parsed.error, parsed.key);
    const reason = validate?.(parsed.values);
    if (reason) return warn(reason);
    const lines: EditLine[] = [];
    const patch: Row = row ? {} : { ...defaults };
    for (const field of shownFields) {
      const k = field.key,
        value = parsed.values[k];
      if (row && sameField(field, row[k], value)) continue;
      if (row && form[k] === editing.initial[k]) continue;
      patch[k] = value;
      if (row || value !== null)
        lines.push({
          label: field.label,
          before: row ? fieldText(field, row[k]) : undefined,
          after: fieldText(field, value),
        });
    }
    if (!row && toggleKey && !shownFields.some((d) => d.key === toggleKey)) {
      lines.push({ label: 'Estado inicial', after: defaults[toggleKey] ? 'Activo' : 'Inactivo' });
    }
    if (fixed && row?.is_demo === true && fixed.is_demo === false)
      lines.push({ label: 'Uso comercial', before: 'Tarifa de muestra', after: 'Tarifa real de la tienda' });
    if (fixed?.flows && row && JSON.stringify(fixed.flows) !== JSON.stringify(row.flows))
      lines.push({ label: 'Despacho', after: 'Solo envíos de esta tienda' });
    if (!lines.length) return warn('No hay cambios para guardar.');
    const data = { ...patch, ...fixed };
    const subject = row ? label(row) : configLabel(data, fields, createLabel);
    setReview({
      info: {
        title: 'Revisar cambios',
        subject,
        detail:
          table === 'shipping_rates'
            ? 'Las tarifas activas se muestran en las compras que cumplan sus condiciones.'
            : heading,
        lines,
        action: 'Confirmar',
      },
      change: { table, idKey, select, filter, row, values: data },
    });
  }
  function toggle(row: T) {
    if (!toggleKey || review) return;
    if (fixed && (row.is_demo || JSON.stringify(row.flows) !== JSON.stringify(fixed.flows))) return open(row);
    const active = !row[toggleKey];
    const nouns: Record<string, string> = {
      shipping_rates: 'esta tarifa',
      shipping_methods: 'este método de envío',
      carriers: 'este transportista',
      pickup_points: 'este punto de retiro',
      lead_time_rules: 'esta regla de preparación',
      commission_rules: 'esta comisión',
      installment_plans: 'esta modalidad de pago',
    };
    const subject = nouns[table] ?? 'este registro';
    setReview({
      info: {
        title: '¿' + (active ? 'Activar ' : 'Desactivar ') + subject + '?',
        subject: label(row),
        detail: table === 'shipping_rates' ? 'Este cambio afecta las próximas opciones de envío.' : heading,
        lines: [{ label: 'Estado', before: active ? 'Inactivo' : 'Activo', after: active ? 'Activo' : 'Inactivo' }],
        action: active ? 'Activar' : 'Desactivar',
        danger: !active,
      },
      change: { table, idKey, select, filter, row, values: { [toggleKey]: active } },
    });
  }
  return (
    <>
      <div ref={top} tabIndex={-1} className="config-block">
        <Card
          title={title ?? heading}
          padded={false}
          actions={
            canCreate ? (
              <Button size="sm" icon={Plus} onClick={() => open(null)}>
                {createLabel}
              </Button>
            ) : undefined
          }
        >
          {list.isPending ? (
            <Loading />
          ) : list.isError ? (
            <ErrorBox error={list.error} onRetry={() => list.refetch()} />
          ) : (
            <>
              {(list.data.length > 6 || query) && (
                <div className="config-search">
                  <label>
                    <Search aria-hidden size={16} />
                    <Input
                      type="search"
                      aria-label="Buscar en la lista"
                      className="pl-10!"
                      placeholder="Buscar en la lista"
                      value={query}
                      onChange={(e) => {
                        setPage(0);
                        setQuery(e.target.value);
                      }}
                    />
                  </label>
                  <span role="status">{filtered.length === 1 ? '1 resultado' : filtered.length + ' resultados'}</span>
                </div>
              )}
              {!shown.length ? (
                <Empty
                  title={
                    page
                      ? 'No hay más resultados'
                      : needle
                        ? 'Sin coincidencias'
                        : emptyTitle === 'Sin registros'
                          ? 'Aún no hay registros'
                          : emptyTitle
                  }
                  body={!page && !needle && canCreate ? 'Usa «' + createLabel + '» para empezar.' : undefined}
                  action={
                    needle ? (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setQuery('');
                          setPage(0);
                        }}
                      >
                        Quitar búsqueda
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <Table className="config-data" head={[...columns.map((c) => c.label), 'Acciones']}>
                  {shown.map((row) => (
                    <tr key={String(row[idKey])}>
                      {columns.map((c) => (
                        <Td key={c.label} className={c.className}>
                          {c.render(row)}
                        </Td>
                      ))}
                      <Td>
                        <div className="config-actions">
                          {toggleKey ? (
                            <div className="config-switch">
                              <Toggle
                                checked={row[toggleKey] === true}
                                label={'Activo · ' + label(row)}
                                onChange={() => toggle(row)}
                              />
                              <span>{row[toggleKey] ? 'Activo' : 'Inactivo'}</span>
                            </div>
                          ) : null}
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={Pencil}
                            aria-label={'Editar ' + label(row)}
                            onClick={() => open(row)}
                          >
                            Editar
                          </Button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </Table>
              )}
            </>
          )}
          {footer ? <div className="config-note">{footer}</div> : null}
        </Card>
        <Pagination
          page={page}
          label={heading}
          more={filtered.length > (page + 1) * pageSize}
          change={(n) => moveCatalogPage(top.current, () => setPage(n))}
        />
      </div>
      <Dialog
        open={!!editing}
        onClose={close}
        title={editing?.row ? (editTitle?.(editing.row) ?? 'Editar ' + label(editing.row)) : createLabel}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              {locked ? 'Cerrar ficha' : 'Cancelar'}
            </Button>
            {!locked && (
              <Button disabled={!!editing?.row && !dirty && !editing.row.is_demo} onClick={prepare}>
                Revisar
              </Button>
            )}
          </>
        }
      >
        {editing && (
          <div ref={formRef} className="config-form grid gap-4 sm:grid-cols-2">
            {locked && (
              <p role="alert" className="sm:col-span-2 text-sm text-danger">
                Vuelve a la lista para comprobar el registro antes de editarlo de nuevo.
              </p>
            )}
            {formError && !formError.key && (
              <p role="alert" tabIndex={-1} className="sm:col-span-2 text-sm text-danger">
                {formError.message}
              </p>
            )}
            {shownFields.map((d) => {
              const v = editing.form[d.key],
                bad = formError?.key === d.key;
              const span =
                d.wide || d.type === 'textarea' || d.type === 'checks' || d.type === 'json'
                  ? 'sm:col-span-2'
                  : undefined;
              if (d.type === 'toggle')
                return (
                  <div
                    key={d.key}
                    className={cx(
                      'flex items-center justify-between gap-3 rounded-[14px] border border-line px-3.5 py-2.5',
                      span,
                    )}
                  >
                    <span className="text-sm font-semibold text-ink-2">{d.label}</span>
                    <Toggle checked={v === true} label={d.label} onChange={(x) => setField(d.key, x)} />
                  </div>
                );
              if (d.type === 'checks') {
                const arr = v as string[];
                return (
                  <fieldset key={d.key} className={span} aria-invalid={bad || undefined}>
                    <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">{d.label}</legend>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {d.options!.map((o) => (
                        <label key={o.value} className="inline-flex min-h-11 items-center gap-2 text-sm">
                          <input
                            name={d.key}
                            type="checkbox"
                            className="accent-[var(--color-brand)]"
                            checked={arr.includes(o.value)}
                            onChange={(e) =>
                              setField(d.key, e.target.checked ? [...arr, o.value] : arr.filter((x) => x !== o.value))
                            }
                          />
                          {o.label}
                        </label>
                      ))}
                    </div>
                    {bad && (
                      <p role="alert" className="text-sm text-danger">
                        {formError?.message}
                      </p>
                    )}
                    {d.hint ? <p className="mt-1 text-[12.5px] text-ink-3">{d.hint}</p> : null}
                  </fieldset>
                );
              }
              return (
                <Field
                  key={d.key}
                  error={bad ? formError?.message : undefined}
                  label={d.label}
                  hint={d.hint}
                  className={span}
                >
                  {d.type === 'select' ? (
                    <Select
                      name={d.key}
                      aria-required={d.required}
                      value={String(v)}
                      onChange={(e) => setField(d.key, e.target.value)}
                    >
                      <option value="" disabled={d.required}>
                        {d.required
                          ? d.options?.length
                            ? 'Elige una opción'
                            : 'Sin opciones disponibles'
                          : 'Sin definir'}
                      </option>
                      {v && !d.options?.some((o) => o.value === v) ? (
                        <option disabled value={String(v)}>
                          Ya no está disponible
                        </option>
                      ) : null}
                      {d.options!.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  ) : d.type === 'textarea' || d.type === 'json' ? (
                    <Textarea
                      name={d.key}
                      aria-required={d.required}
                      rows={d.type === 'json' ? 8 : 3}
                      className={d.type === 'json' ? 'font-mono text-[13px]' : undefined}
                      value={String(v)}
                      onChange={(e) => setField(d.key, e.target.value)}
                    />
                  ) : (
                    <Input
                      name={d.key}
                      aria-required={d.required}
                      value={String(v)}
                      inputMode={d.type === 'int' ? 'numeric' : d.type === 'decimal' ? 'decimal' : undefined}
                      className={d.type === 'int' || d.type === 'decimal' ? 'tabular' : undefined}
                      onChange={(e) => setField(d.key, e.target.value)}
                    />
                  )}
                </Field>
              );
            })}
          </div>
        )}
      </Dialog>
      {review && (
        <RecordReview
          info={review.info}
          change={review.change}
          done={() => {
            setReview(null);
            setEditing(null);
            toast.ok('Cambios guardados');
          }}
          back={() => setReview(null)}
          blocked={() => {
            setReview(null);
            setLocked(true);
          }}
        />
      )}
    </>
  );
}
