'use client';
import { PAYMENT_RECORD_LABEL, paymentRecordAmount } from '@kora/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileImage, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/toast';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Empty,
  ErrorBox,
  Field,
  Input,
  Loading,
  Notice,
  PageHeader,
  Table,
  Tabs,
  Td,
  Textarea,
} from '@/components/ui';
import { ago, dateTime, money, paymentTone, RATE_SOURCE_LABEL } from '@/lib/format';
import { useRouter } from 'next/navigation';
import { validPanelId } from '@/lib/panel-navigation';
import { useProfiles, useQueryId } from '@/lib/hooks';
import { db, koraForActor, run } from '@/lib/kora';
import { partialAmount, reviewDecision, reviewable, type ReviewMode } from '@/lib/payment-review';
import { usePanelTab } from '@/lib/panel-filters';
import { useAuth } from '@/lib/auth';
import { ugcOwner } from '@/lib/ugc-owner';
import './review.css';

type Row = {
  id: string;
  number: string;
  order_id: string;
  buyer_id: string;
  quote_id: string;
  method_code: string;
  currency: string;
  amount: string;
  amount_received: string | null;
  rate_applied: string;
  base_usd: string;
  fee_usd: string;
  usd_recognized: string | null;
  reference: string | null;
  proof_path: string | null;
  payer_name: string | null;
  payer_bank: string | null;
  payer_phone: string | null;
  declared_paid_at: string | null;
  updated_at: string;
  status: string;
  provider: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  orders: { number: string; total_usd: string; paid_usd: string } | null;
  payment_methods: { name: string; kind: string } | null;
  payment_quotes: { rate_source: string; rate_observed_at: string; issued_at: string; expires_at: string } | null;
};
type Filter = 'pending' | 'confirmed' | 'rejected';

export default function PaymentsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PaymentEntry />
    </Suspense>
  );
}
const pageSize = 100;
const fields =
  'id,number,order_id,buyer_id,quote_id,method_code,currency,amount,amount_received,rate_applied,base_usd,fee_usd,usd_recognized,reference,proof_path,payer_name,payer_bank,payer_phone,declared_paid_at,status,provider,verified_at,rejection_reason,created_at,updated_at';
const clean = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
const details =
  fields +
  ',orders(number,total_usd,paid_usd),payment_methods(name,kind),payment_quotes(rate_source,rate_observed_at,issued_at,expires_at)';

function PaymentEntry() {
  const id = useQueryId();
  if (!id) return <PaymentQueue />;
  if (!validPanelId(id)) return <MissingPayment />;
  return <SinglePayment key={id} id={id} />;
}

function MissingPayment() {
  return (
    <Empty
      title="Pago no disponible"
      body="Revisa el enlace y la cuenta con la que entraste."
      action={
        <Link href="/admin/pagos" className="font-semibold text-brand">
          Ver todos los pagos
        </Link>
      }
    />
  );
}

function SinglePayment({ id }: { id: string }) {
  const { userId } = useAuth();
  const router = useRouter();
  const q = useQuery({
    queryKey: ['admin-payments', userId, 'detail', id],
    enabled: !!userId,
    queryFn: () => run<Row | null>(db('payments').select(details).eq('id', id).maybeSingle()),
    refetchOnWindowFocus: false,
    staleTime: 0,
  });
  const name = useProfiles([q.data?.buyer_id]);
  if (q.isPending || (!q.isFetchedAfterMount && q.isFetching)) return <Loading />;
  if (q.isError) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const p = q.data;
  if (!p || p.id !== id) return <MissingPayment />;
  return (
    <SingleReview
      payment={p}
      buyerName={name(p.buyer_id)}
      onClose={() => router.replace('/admin/pedidos/ver?id=' + encodeURIComponent(p.order_id) + '#pagos')}
    />
  );
}

// Freeze the details that the operator actually saw. Confirmation rechecks them.
function SingleReview({ payment, buyerName, onClose }: { payment: Row; buyerName: string; onClose: () => void }) {
  const [shown] = useState(payment);
  return (
    <>
      <PageHeader title={'Pago ' + shown.number} description={'Pedido ' + (shown.orders?.number ?? '')} />
      <Button variant="secondary" onClick={onClose}>
        Volver al pedido
      </Button>
      <ReviewDialog payment={shown} buyerName={buyerName} onClose={onClose} />
    </>
  );
}
function PaymentQueue() {
  const { userId } = useAuth();
  const [filter, setFilter] = usePanelTab<Filter>(['pending', 'confirmed', 'rejected']);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Row | null>(null);
  const statuses =
    filter === 'pending'
      ? ['pending_verification', 'processing']
      : filter === 'confirmed'
        ? ['confirmed', 'refunded']
        : ['rejected', 'failed'];
  const q = useQuery({
    queryKey: ['admin-payments', userId, filter, page],
    queryFn: () =>
      run<Row[]>(
        db('payments')
          .select(details)
          .in('status', statuses)
          .order('created_at', { ascending: filter === 'pending' })
          .order('id')
          .range(page * pageSize, (page + 1) * pageSize),
      ),
    refetchInterval: filter === 'pending' ? 30000 : false,
    enabled: !!userId,
  });
  const rows = (q.data ?? []).slice(0, pageSize);
  const more = (q.data?.length ?? 0) > pageSize;
  const name = useProfiles(rows.map((p) => p.buyer_id));
  const text = clean(query);
  const selected = !text
    ? rows
    : rows.filter((p) =>
        clean(
          [
            p.number,
            p.orders?.number,
            p.reference,
            p.payer_name,
            name(p.buyer_id),
            p.payment_methods?.name,
            p.method_code,
          ].join(' '),
        ).includes(text),
      );
  function showPage(n: number) {
    setQuery('');
    setPage(n);
    document.querySelector<HTMLElement>('#payment-tabs [aria-selected=true]')?.focus();
  }

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Verificar pagos"
        description="Antes de aprobar, confirma el ingreso en tu banco o billetera. El comprobante por sí solo no basta."
      />
      <div id="payment-tabs">
        <Tabs
          value={filter}
          onChange={(next) => {
            setFilter(next);
            setQuery('');
            setPage(0);
          }}
          items={[
            { value: 'pending', label: 'Pendientes' },
            { value: 'confirmed', label: 'Confirmados' },
            { value: 'rejected', label: 'Rechazados' },
          ]}
        />
      </div>
      {!q.isPending && !q.isError && rows.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Input
            className="min-w-0 flex-[1_1_240px]"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            aria-label="Filtrar pagos de esta página por pago, pedido, referencia, cliente o método"
            placeholder="Pago, pedido o referencia"
          />
          <span className="text-sm text-ink-2" role="status">
            {text ? `${selected.length} de ${rows.length}` : rows.length}
            {rows.length === 1 ? ' pago' : ' pagos'}
            {more || page ? ' en esta página' : ''}
          </span>
        </div>
      )}
      <Card padded={false}>
        {q.isPending ? (
          <Loading />
        ) : q.isError ? (
          <ErrorBox error={q.error} onRetry={() => q.refetch()} />
        ) : !rows.length ? (
          <Empty
            title={page ? 'No hay más pagos' : filter === 'pending' ? 'No hay pagos por verificar' : 'Sin registros'}
            body={
              !page && filter === 'pending'
                ? 'Los pagos enviados por los compradores aparecerán aquí, empezando por el más antiguo.'
                : undefined
            }
          />
        ) : !selected.length ? (
          <div className="p-4 text-center">
            <p className="text-sm">Sin coincidencias en esta página.</p>
            <Button variant="ghost" onClick={() => setQuery('')}>
              Limpiar búsqueda
            </Button>
          </div>
        ) : (
          <Table className="payment-list" head={['Pago', 'Pagador', 'Método', 'Monto', 'Estado', '']}>
            {selected.map((p) => (
              <tr key={p.id} className="hover:bg-sunken/50">
                <Td className="font-semibold">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 lg:flex-col lg:items-start">
                    <span>{p.number}</span>
                    <Link
                      prefetch={false}
                      className="font-semibold text-brand text-[13px]"
                      href={`/admin/pedidos/ver?id=${p.order_id}`}
                    >
                      {p.orders?.number ? `Pedido ${p.orders.number}` : 'Ver pedido'}
                    </Link>
                  </div>
                </Td>
                <Td>{p.payer_name || name(p.buyer_id)}</Td>
                <Td className="max-w-[15rem]">
                  {p.payment_methods?.name ?? p.method_code}
                  {p.reference && (
                    <span className="block font-mono text-[12px] text-ink-2 [overflow-wrap:anywhere]">
                      <span className="sr-only">Referencia </span>
                      {p.reference}
                    </span>
                  )}
                </Td>
                <Td className="tabular whitespace-nowrap">
                  <span className="font-semibold">
                    {paymentRecordAmount(p).adjusted ? 'Recibido ' : ''}
                    {money(paymentRecordAmount(p).amount, p.currency)}
                  </span>
                  {paymentRecordAmount(p).adjusted ? (
                    <span className="block text-[12px] text-ink-2">Reportado {money(p.amount, p.currency)}</span>
                  ) : (
                    (p.currency !== 'USD' || Number(p.fee_usd) > 0) && (
                      <span className="block text-[12px] text-ink-3">
                        {money(Number(p.base_usd) + Number(p.fee_usd), 'USD')}
                        {p.currency !== 'USD'
                          ? ` · tasa ${Number(p.rate_applied).toLocaleString('es-VE', { maximumFractionDigits: 8 })}`
                          : ''}
                      </span>
                    )
                  )}
                </Td>
                <Td>
                  <Badge tone={paymentTone[p.status]}>{PAYMENT_RECORD_LABEL[p.status] ?? p.status}</Badge>
                  <time className="block text-[12px] text-ink-2" dateTime={p.created_at} title={dateTime(p.created_at)}>
                    {ago(p.created_at)}
                  </time>
                </Td>
                <Td className="text-right">
                  <Button size="sm" variant={filter === 'pending' ? 'primary' : 'secondary'} onClick={() => setOpen(p)}>
                    {filter === 'pending' ? 'Revisar' : 'Ver'}
                    <span className="sr-only"> pago {p.number}</span>
                  </Button>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {(!!page || more) && (
        <nav className="mt-4 flex flex-wrap items-center justify-center gap-3" aria-label="Páginas de pagos">
          {page > 0 && (
            <Button variant="secondary" onClick={() => showPage(page - 1)}>
              Anterior
            </Button>
          )}
          <span className="text-sm" role="status">
            Página {page + 1}
          </span>
          {more && (
            <Button variant="secondary" onClick={() => showPage(page + 1)}>
              Siguiente
            </Button>
          )}
        </nav>
      )}
      {open && (
        <ReviewDialog key={open.id} payment={open} buyerName={name(open.buyer_id)} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function ReviewDialog({ payment: p, buyerName, onClose }: { payment: Row; buyerName: string; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { userId, isAdmin } = useAuth();
  const [owner] = useState(() => ugcOwner.snapshot());
  const [mode, setMode] = useState<ReviewMode>('view');
  const [received, setReceived] = useState('');
  const [note, setNote] = useState('');
  const [rejection, setRejection] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const reviewBusy = useRef(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [failure, setFailure] = useState('');
  const quote = money(p.amount, p.currency);
  const record = paymentRecordAmount(p);
  const confirmed = p.status === 'confirmed' || p.status === 'refunded';
  const pending = reviewable(p.status);
  const isProvider = p.payment_methods?.kind === 'automated';
  const result = reviewDecision(mode, p.amount, received, note, rejection);
  const amountError = mode === 'partial' && received.length > 0 ? partialAmount(p.amount, received).error : null;
  const accepted = result.decision?.approve ? result.decision.options.amountReceived : undefined;
  const canContinue = pending && !!userId && isAdmin && !!result.decision && !needsRefresh;
  function switchMode(next: ReviewMode) {
    if (reviewBusy.current) return;
    setMode(next);
    setFailure('');
  }
  useEffect(() => {
    if (mode === 'view' && !failure) return;
    const target = panel.current;
    if (!target) return;
    if (target.parentElement) target.parentElement.scrollTop = 0;
    const first = target.querySelector<HTMLElement>('input,textarea');
    (failure ? target : (first ?? target)).focus({ preventScroll: true });
  }, [mode, failure]);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofError, setProofError] = useState(false);
  const [proofFormat, setProofFormat] = useState<'image' | 'pdf' | 'file'>('file');
  const [imageError, setImageError] = useState(false);
  const [proofAttempt, setProofAttempt] = useState(0);
  const retryProof = () => {
    setProofError(false);
    setImageError(false);
    setProofUrl(null);
    setProofAttempt((attempt) => attempt + 1);
  };

  useEffect(() => {
    // the dialog is keyed by payment, so its form state starts fresh for each one
    if (!p?.proof_path) return;
    let url: string | null = null;
    let cancelled = false;
    const path = p.proof_path;
    if (!userId || !isAdmin || owner !== ugcOwner.snapshot()) return;
    koraForActor(userId)
      .then(async ({ client, assertCurrent }) => {
        if (cancelled || owner !== ugcOwner.snapshot()) return;
        const { data, error } = await client.storage.from('payment-proofs').download(path);
        await assertCurrent();
        if (cancelled || owner !== ugcOwner.snapshot()) return;
        if (error || !data) return setProofError(true);
        const mime = data.type.toLowerCase().split(';')[0] ?? '';
        setProofFormat(mime === 'application/pdf' ? 'pdf' : /^image\/(png|jpeg|webp)$/.test(mime) ? 'image' : 'file');
        url = URL.createObjectURL(data);
        setProofUrl(url);
      })
      .catch(() => {
        if (!cancelled) setProofError(true);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [p.id, p.proof_path, proofAttempt, userId, isAdmin, owner]);

  const refresh = () => {
    for (const key of [
      'admin-payments',
      'admin-dashboard',
      'admin-orders',
      'admin-order',
      'admin-order-ledger',
      'payment-obligations',
    ])
      void qc.invalidateQueries({ queryKey: [key] });
  };
  const review = useMutation({
    // If the connection fails after the server commits, require a fresh read
    // instead of automatically replaying an irreversible decision.
    retry: false,
    networkMode: 'always',
    mutationFn: async () => {
      const decision = reviewDecision(mode, p.amount, received, note, rejection).decision;
      if (!decision || !pending || !isAdmin || !userId || owner !== ugcOwner.snapshot() || needsRefresh)
        throw new Error('Vuelve a abrir el pago y verifica los datos.');
      const bound = await koraForActor(userId);
      const latest = await run<Row | null>(bound.client.from('payments').select(fields).eq('id', p.id).maybeSingle());
      await bound.assertCurrent();
      if (owner !== ugcOwner.snapshot()) throw new Error('La sesión cambió.');
      if (
        !latest ||
        !reviewable(latest.status) ||
        !latest.updated_at ||
        (
          [
            'id',
            'number',
            'buyer_id',
            'order_id',
            'quote_id',
            'method_code',
            'currency',
            'amount',
            'amount_received',
            'reference',
            'proof_path',
            'status',
            'updated_at',
          ] as const
        ).some((key) => latest[key] !== p[key])
      )
        return { kind: 'stale' as const };
      const response = await bound.api.admin.reviewPayment(p.id, decision.approve, decision.options);
      await bound.assertCurrent();
      if (response?.status !== (decision.approve ? 'confirmed' : 'rejected'))
        throw new Error('No se pudo confirmar el resultado.');
      return { kind: 'done' as const, status: response.status };
    },
    onSuccess: (r) => {
      if (owner !== ugcOwner.snapshot()) return;
      refresh();
      if (r.kind === 'stale') {
        setNeedsRefresh(true);
        setFailure('El pago cambió mientras lo revisabas. No se envió tu decisión. Consulta la lista actualizada.');
        return;
      }
      toast.ok(r.status === 'confirmed' ? `Pago ${p.number} confirmado` : `Pago ${p.number} rechazado`);
      onClose();
    },
    onError: () => {
      if (owner !== ugcOwner.snapshot()) return;
      setNeedsRefresh(true);
      setFailure(
        'No pudimos comprobar el resultado. Revisa el estado actualizado del pago antes de intentarlo de nuevo.',
      );
      refresh();
    },
    onSettled: () => {
      reviewBusy.current = false;
    },
  });
  const decide = () => {
    if (reviewBusy.current || !canContinue) return;
    reviewBusy.current = true;
    review.mutate();
  };
  const header =
    mode === 'view'
      ? `Pago ${p.number}`
      : mode === 'partial'
        ? 'Abono parcial'
        : mode === 'reject'
          ? 'Rechazar pago'
          : 'Confirmar pago';
  return (
    <Dialog
      open
      onClose={() => {
        if (!reviewBusy.current) onClose();
      }}
      busy={review.isPending}
      wide={mode === 'view' && !!p.proof_path}
      title={header}
      footer={
        pending &&
        (needsRefresh ? (
          <Button
            onClick={() => {
              refresh();
              onClose();
            }}
          >
            Volver a la lista
          </Button>
        ) : mode === 'view' ? (
          <div className="payment-options">
            <Button variant="ghost" onClick={() => switchMode('reject')}>
              Rechazar
            </Button>
            <Button variant="secondary" onClick={() => switchMode('partial')}>
              Abono parcial
            </Button>
            <Button icon={ShieldCheck} onClick={() => switchMode('full')}>
              Monto completo
            </Button>
          </div>
        ) : (
          <div className="payment-decision">
            <Button variant="ghost" disabled={review.isPending} onClick={() => switchMode('view')}>
              Volver
            </Button>
            <Button
              variant={mode === 'reject' ? 'danger' : 'primary'}
              disabled={!canContinue || review.isPending}
              loading={review.isPending}
              onClick={decide}
            >
              {mode === 'partial' ? 'Registrar abono' : mode === 'reject' ? 'Rechazar pago' : 'Confirmar total'}
            </Button>
          </div>
        ))
      }
    >
      <div className="payment-review" ref={panel} tabIndex={-1}>
        {failure && (
          <div role="alert">
            <Notice tone="warning">{failure}</Notice>
          </div>
        )}
        {!needsRefresh && (
          <>
            <div className="rounded-[14px] bg-sunken p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold text-ink-2">
                <span>
                  {mode === 'view'
                    ? (p.payment_methods?.name ?? p.method_code)
                    : p.number + ' · ' + (p.payment_methods?.name ?? p.method_code)}
                </span>
                {mode === 'view' && (
                  <Badge tone={paymentTone[p.status]}>{PAYMENT_RECORD_LABEL[p.status] ?? p.status}</Badge>
                )}
              </div>
              <p className="mt-1 text-[13px] text-ink-2">
                {pending ? 'Monto esperado' : confirmed ? 'Monto recibido' : 'Monto reportado'}
              </p>
              <p className="tabular text-2xl font-bold tracking-tight">{money(record.amount, p.currency)}</p>
              {record.adjusted && <p className="mt-1 text-sm text-ink-2">Monto reportado · {quote}</p>}
              <p className="mt-1 text-sm">
                Referencia <strong className="font-mono">{p.reference || 'Sin referencia'}</strong>
              </p>
              {mode !== 'view' && (
                <p className="mt-1 text-sm">
                  {p.orders?.number} · {p.payer_name || buyerName}
                </p>
              )}
            </div>
            {mode === 'full' && (
              <>
                <Notice tone="warning" title="Antes de confirmar">
                  {isProvider
                    ? 'Comprueba el ingreso en el panel del proveedor. '
                    : 'Comprueba el ingreso en el banco o la billetera. '}
                  Al confirmar registrarás {quote}, se actualizará el saldo del pedido y se avisará al cliente.
                </Notice>
                {result.error && (
                  <p role="alert" className="text-sm text-danger">
                    {result.error}
                  </p>
                )}
              </>
            )}
            {mode === 'reject' && (
              <>
                <Field label="Motivo del rechazo" hint="El cliente recibirá este mensaje.">
                  <Textarea
                    rows={3}
                    disabled={review.isPending}
                    value={rejection}
                    onChange={(e) => setRejection(e.target.value)}
                    placeholder="Explica qué debe revisar el cliente."
                  />
                </Field>
              </>
            )}
            {mode === 'partial' && (
              <>
                <Field
                  label={`Monto recibido en ${p.currency}`}
                  hint="Solo si llegó menos del total. Usa coma o punto para los decimales."
                  error={amountError}
                >
                  <Input
                    type="text"
                    autoComplete="off"
                    inputMode="decimal"
                    value={received}
                    disabled={review.isPending}
                    onChange={(e) => setReceived(e.target.value)}
                  />
                </Field>
                <Field label="Nota interna" hint="Explica la diferencia para el equipo.">
                  <Textarea
                    rows={2}
                    value={note}
                    disabled={review.isPending}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </Field>
                <div role="status">
                  {accepted != null && (
                    <Notice tone="info" title={'Vas a registrar ' + money(accepted, p.currency)}>
                      El pedido se abonará proporcionalmente en USD. Se avisará al cliente.
                    </Notice>
                  )}
                </div>
              </>
            )}
            {mode === 'view' && (
              <>
                {pending && isProvider && (
                  <Notice tone="info">
                    El proveedor confirma este pago automáticamente. Revisa el ingreso en su panel antes de intervenir.
                  </Notice>
                )}
                <div
                  className={
                    p.proof_path
                      ? 'grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,300px)]'
                      : 'grid min-w-0 gap-4'
                  }
                >
                  <dl className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,146px),1fr))] content-start gap-x-4 gap-y-3 text-sm">
                    <Item
                      label="Pedido"
                      value={
                        <Link
                          prefetch={false}
                          className="font-semibold text-brand"
                          href={`/admin/pedidos/ver?id=${p.order_id}`}
                        >
                          {p.orders?.number || 'Ver pedido'}
                        </Link>
                      }
                    />
                    <Item label="Cliente" value={buyerName} />
                    {p.payer_name && p.payer_name !== buyerName && <Item label="Pagador" value={p.payer_name} />}
                    {(p.payer_bank || p.payer_phone) && (
                      <Item
                        label="Banco y teléfono"
                        value={[p.payer_bank, p.payer_phone].filter(Boolean).join(' · ')}
                      />
                    )}
                    {p.currency !== 'USD' && (
                      <Item
                        label={record.adjusted ? 'Cotización original' : 'Equivale a'}
                        value={<span className="tabular">{money(Number(p.base_usd) + Number(p.fee_usd), 'USD')}</span>}
                      />
                    )}
                    {Number(p.fee_usd) > 0 && <Item label="Cargo incluido" value={money(p.fee_usd, 'USD')} />}
                    {p.currency !== 'USD' && (
                      <Item
                        label="Tasa aplicada"
                        value={
                          <span className="tabular">
                            {Number(p.rate_applied).toLocaleString('es-VE', { maximumFractionDigits: 8 })}
                            {p.payment_quotes?.rate_source
                              ? ' · ' +
                                (RATE_SOURCE_LABEL[p.payment_quotes.rate_source] ?? p.payment_quotes.rate_source)
                              : ''}
                          </span>
                        }
                      />
                    )}
                    {p.payment_quotes?.issued_at && (
                      <Item label="Cotización emitida" value={dateTime(p.payment_quotes.issued_at)} />
                    )}
                    {p.declared_paid_at && <Item label="Fecha indicada" value={dateTime(p.declared_paid_at)} />}
                    <Item label="Enviado por el cliente" value={dateTime(p.created_at)} />
                    {!confirmed && p.amount_received != null && (
                      <Item label="Importe por verificar" value={money(p.amount_received, p.currency)} />
                    )}
                    {p.usd_recognized != null && (
                      <Item label="Reconocido en USD" value={money(p.usd_recognized, 'USD')} />
                    )}
                    {p.verified_at && <Item label="Revisado" value={dateTime(p.verified_at)} />}
                    {p.rejection_reason && <Item label="Motivo" value={p.rejection_reason} />}
                  </dl>
                  <div>
                    <p className="mb-2 text-[13px] font-semibold text-ink-2">Comprobante</p>
                    {!p.proof_path ? (
                      <div className="grid min-h-20 place-items-center rounded-[16px] border border-dashed border-line-strong text-center text-sm text-ink-3">
                        <span>
                          <FileImage className="mx-auto mb-2" />
                          Sin comprobante adjunto
                        </span>
                      </div>
                    ) : proofError ? (
                      <Notice tone="danger">
                        <p>No pudimos abrir el comprobante.</p>
                        <Button variant="ghost" size="sm" onClick={retryProof}>
                          Reintentar comprobante
                        </Button>
                      </Notice>
                    ) : proofUrl ? (
                      <div className="flex flex-col gap-3">
                        {proofFormat === 'image' && !imageError ? (
                          <a
                            href={proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Abrir comprobante en otra pestaña"
                          >
                            <img
                              src={proofUrl}
                              alt={`Comprobante del pago ${p.number}`}
                              onError={() => setImageError(true)}
                              className="max-h-[420px] w-full rounded-[16px] border border-line object-contain"
                            />
                          </a>
                        ) : (
                          <div className="rounded-[14px] border border-line bg-sunken p-4 text-sm text-ink-2">
                            <FileImage aria-hidden="true" className="mb-2 text-brand" />
                            <p className="font-semibold text-ink">
                              {proofFormat === 'pdf' ? 'Comprobante PDF' : 'Comprobante adjunto'}
                            </p>
                            <p className="mt-1">
                              {imageError
                                ? 'La vista previa no está disponible. Puedes abrir el archivo original.'
                                : proofFormat === 'file'
                                  ? 'Este formato se descarga sin abrirlo dentro del panel.'
                                  : 'Abre el documento para revisar el comprobante completo.'}
                            </p>
                          </div>
                        )}
                        <a
                          href={proofUrl}
                          target={proofFormat === 'file' ? undefined : '_blank'}
                          rel={proofFormat === 'file' ? undefined : 'noopener noreferrer'}
                          download={proofFormat === 'file' ? `comprobante-${p.number}.bin` : undefined}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong px-4 py-2 text-sm font-semibold text-brand"
                        >
                          {proofFormat === 'pdf'
                            ? 'Abrir comprobante PDF'
                            : proofFormat === 'file'
                              ? 'Descargar archivo adjunto'
                              : 'Abrir archivo original'}
                        </a>
                      </div>
                    ) : (
                      <div className="h-36 animate-pulse rounded-[16px] bg-sunken" />
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] font-semibold text-ink-3">{label}</dt>
      <dd className="mt-0.5 text-ink">{value}</dd>
    </div>
  );
}
