'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, newIdempotencyKey, type Payment, type PaymentQuote } from '@kora/api';
import { orderBalanceUsd, nextBuyerPayment, obligationBalanceUsd, validateUpload, normalizeReference, PAYMENT_RECORD_LABEL } from '@kora/core';
import { ChevronLeft, CreditCard, Check, Clock3 } from 'lucide-react';
import { browser } from '@/lib/browser';
import { money } from '@/lib/format';
import { currency, date, safeExternal } from '@/lib/purchase';
import { ownOrderKey, useOwnOrder } from './orders';
import { Empty } from './states';
import { QueryError } from './buyer';
export function PaymentPage({ buyerId, id }: { buyerId: string; id: string }) {
  const order = useOwnOrder(buyerId, id);
  const methods = useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => browser().api.payments.methods(),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });
  const [checkedAgain, setCheckedAgain] = useState(false);
  const availableMethods = methods.data?.filter(m => m.enabled) ?? [];
  const verifyMethod = async (code: string) => {
    const available = await methods.refetch();
    if (!available.isSuccess || !available.data.some((m) => m.code === code && m.enabled))
      throw new ApiError({
        code: 'method_unavailable',
        message: 'Este método de pago no está disponible por ahora. Tu pedido se conserva.',
      });
  };
  const qc = useQueryClient();
  const [method, setMethod] = useState('');
  const [quote, setQuote] = useState<PaymentQuote | null>(null);
  const create = useMutation({
    mutationFn: async () => {
      await verifyMethod(method);
      return browser().api.payments.quote(id, method);
    },
    onSuccess: (q) => {
      setQuote(q);
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('payment-heading')?.focus();
    },
  });
  const cancel = useMutation({
    mutationFn: (payment: string) => browser().api.payments.cancelOnline(payment),
    onSuccess: () => qc.invalidateQueries({ queryKey: ownOrderKey(buyerId, id) }),
  });
  if (order.isPending)
    return (
      <section className="state" role="status">
        Cargando opciones de pago…
      </section>
    );
  if (order.isError) return <QueryError error={order.error} retry={() => order.refetch()} />;
  const o = order.data;
  if (!o)
    return (
      <Empty
        title="Este pedido no está disponible"
        text="Comprueba el enlace y la cuenta de la compra."
        href="/pedidos"
        action="Ver mis pedidos"
      />
    );
  const pending = o.payments.filter((p) => p.status === 'pending_verification' || p.status === 'processing');
  const next = nextBuyerPayment(o);
  const outstanding = orderBalanceUsd(o);
  const needsRefresh = !next && outstanding>0 && o.status!=='cancelled' && o.payment_status!=='refund_due';
  return (
    <div className="wrap commerce-page payment-page">
      <Link prefetch={false} href={`/pedidos/${id}`} className="text-link">
        <ChevronLeft size={17} aria-hidden="true" />Ver mi pedido
      </Link>
      <div className="commerce-heading">
        <span className="eyebrow">PEDIDO {o.number}</span>
        <h1 id="payment-heading" tabIndex={-1}>
          {pending.length || !next ? 'Estado del pago' : quote ? 'Completa tu pago' : 'Elige cómo pagar'}
        </h1>
        {(next || pending.length>0) && <p>Tu pedido está guardado. El pago se confirma después de su revisión.</p>}
        {next && !pending.length && !quote && (
          <div className="payment-due">
            <span>
              {next.kind === 'down_payment'
                ? 'Anticipo'
                : next.kind === 'installment'
                  ? 'Próxima cuota'
                  : 'Pago pendiente'}
            </span>
            <strong>{money(obligationBalanceUsd(next))}</strong>
          </div>
        )}
      </div>
      <div className="purchase-layout">
        <section className="purchase-content">
          {o.status === 'cancelled' ? (
            <p className="notice">Este pedido fue cancelado y no admite nuevos pagos.</p>
          ) : pending.length ? (
            pending.map((p) => (
              <div className="payment-pending" key={p.id}>
                <Clock3 size={30} />
                <h2>
                  {p.status === 'pending_verification' ? 'Estamos verificando tu pago' : 'Tu pago está en proceso'}
                </h2>
                <p>
                  {p.number} · {currency(p.amount, p.currency)}
                </p>
                <p>{p.reference ? `Referencia ${p.reference}` : 'Consulta aquí el resultado del pago.'}</p>
                <p>No necesitas enviarlo otra vez. Te avisaremos cuando cambie su estado.</p>
                {p.status === 'processing' && safeExternal(p.provider_checkout_url) && (
                  <a
                    className="button"
                    href={safeExternal(p.provider_checkout_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Retomar pago
                  </a>
                )}
                {p.status === 'processing' && p.provider && (
                  <button
                    className="button secondary"
                    disabled={cancel.isPending}
                    onClick={() => {
                      if (window.confirm('Cancela este intento sólo si no completaste el pago. ¿Deseas continuar?'))
                        cancel.mutate(p.id);
                    }}
                  >
                    Cancelar intento
                  </button>
                )}
                <Link prefetch={false} className="button secondary" href={`/pedidos/${id}`}>
                  Ver mi pedido
                </Link>
              </div>
            ))
          ) : !next ? (
            <div className="payment-pending">
              {needsRefresh || o.payment_status==='refund_due' ? <Clock3/> : <Check />}
              <h2>{needsRefresh ? 'Revisa el estado de tu pedido antes de pagar' : o.payment_status==='refund_due' ? 'Hay una devolución pendiente a tu favor' : 'Este pedido no tiene pagos pendientes'}</h2>
              <Link prefetch={false} className="button" href={`/pedidos/${id}`}>
                Ver mi pedido
              </Link>
            </div>
          ) : quote ? (
            <PaymentForm
              key={quote.id}
              quote={quote}
              buyerId={buyerId}
              orderId={id}
              methodAvailable={methods.isSuccess && !methods.isFetching && methods.data.some((m) => m.code === quote.method.code && m.enabled)}
              checkingMethod={methods.isFetching || methods.isPending}
              verifyMethod={() => verifyMethod(quote.method.code)}
              refreshMethods={() => { void methods.refetch(); }}
              onBack={() => setQuote(null)}
              onSent={async () => {
                setQuote(null);
                await qc.invalidateQueries({ queryKey: ownOrderKey(buyerId, id) });
              }}
            />
          ) : (
            <>
              {methods.fetchStatus === 'paused' ? (
                <p className="notice" role="status">Sin conexión. Volveremos a consultar los métodos cuando vuelvas a conectarte.</p>
              ) : methods.isPending && <p role="status">Cargando métodos…</p>}
              {methods.isError && <QueryError error={methods.error} retry={() => methods.refetch()} />}
              {methods.isSuccess && methods.fetchStatus !== 'paused' && !availableMethods.length && (
                <div className="payment-no-methods">
                  <div role="status">
                    <strong>{checkedAgain ? 'Aún no hay métodos disponibles' : 'No hay métodos disponibles'}</strong>
                    <p>{methods.isFetching ? 'Consultando opciones de pago…' : 'Puedes intentarlo más tarde desde Mis pedidos.'}</p>
                  </div>
                  <button className="button secondary" disabled={methods.isFetching}
                    onClick={() => { setCheckedAgain(true); void methods.refetch(); }}>Volver a consultar</button>
                </div>
              )}
              {availableMethods.map((m) => (
                <label className="option-row payment-method" key={m.code}>
                  <CreditCard size={23} />
                  <span>
                    <strong>{m.name}</strong>
                    <span>{m.currency}</span>
                  </span>
                  <input
                    type="radio"
                    name="method"
                    checked={method === m.code}
                    onChange={() => setMethod(m.code)}
                    disabled={create.isPending}
                  />
                </label>
              ))}
              {create.isError && (
                <QueryError
                  error={create.error}
                  retry={() => {
                    if (!create.isPending && !order.isFetching && methods.isSuccess && !methods.isFetching && methods.data.some((m) => m.code === method && m.enabled))
                      create.mutate();
                  }}
                />
              )}
              {availableMethods.length > 0 && <button
                className="button"
                disabled={!methods.isSuccess || methods.fetchStatus !== 'idle' || !availableMethods.some((m) => m.code === method) || create.isPending || order.fetchStatus !== 'idle'}
                onClick={() => create.mutate()}
              >
                {create.isPending ? 'Consultando importe…' : 'Consultar importe a pagar'}
              </button>}
            </>
          )}
          {cancel.isError && (
            <QueryError
              error={cancel.error}
              retry={() => {
                const payment = pending.find(
                  (p) => p.id === cancel.variables && p.status === 'processing' && p.provider,
                );
                if (
                  payment &&
                  !cancel.isPending &&
                  window.confirm('Cancela este intento sólo si no completaste el pago. ¿Deseas continuar?')
                )
                  cancel.mutate(payment.id);
                else if (!payment) {
                  cancel.reset();
                  void order.refetch();
                }
              }}
            />
          )}
        </section>
        <aside className="purchase-summary">
          <h2>Resumen</h2>
          <div>
            <span>Total del pedido</span>
            <strong>{money(o.total_usd)}</strong>
          </div>
          <div>
            <span>Pagado y confirmado</span>
            <strong>{money(o.paid_usd)}</strong>
          </div>
          {o.status!=='cancelled' && outstanding>0 && (!next || obligationBalanceUsd(next)!==outstanding) && (
            <div><span>Saldo pendiente</span><strong>{money(outstanding)}</strong></div>
          )}
          {next && (
            <div className="summary-total">
              <span>
                {pending.length
                  ? 'Pendiente de confirmación'
                  : next.kind === 'installment'
                    ? 'Próxima cuota'
                    : next.kind === 'down_payment'
                      ? 'Anticipo'
                      : 'Pago pendiente'}
              </span>
              <strong>{money(obligationBalanceUsd(next))}</strong>
            </div>
          )}
          <button className="text-button" disabled={order.isFetching} onClick={() => order.refetch()}>
            Actualizar estado
          </button>
        </aside>
      </div>
    </div>
  );
}
const instructionLabels: Record<string, string> = {
  banco: 'Banco',
  titular: 'Titular',
  telefono: 'Teléfono',
  documento: 'RIF / Cédula',
  cuenta: 'Cuenta',
  correo: 'Correo',
  red: 'Red',
  direccion: 'Dirección',
};
function PaymentForm({
  quote: q,
  buyerId,
  orderId,
  methodAvailable,
  checkingMethod,
  verifyMethod,
  refreshMethods,
  onBack,
  onSent,
}: {
  quote: PaymentQuote;
  buyerId: string;
  orderId: string;
  methodAvailable: boolean;
  checkingMethod: boolean;
  verifyMethod: () => Promise<void>;
  refreshMethods: () => void;
  onBack: () => void;
  onSent: () => Promise<void>;
}) {
  const [reference, setReference] = useState('');
  const [bank, setBank] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [proof, setProof] = useState<string | null>(null);
  const [problem, setProblem] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');
  const [unknown, setUnknown] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [online, setOnline] = useState<string | null>(null);
  const [sent, setSent] = useState<Payment | null>(null);
  const [key] = useState(() => newIdempotencyKey('web-pay'));
  const locked = useRef(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const expired = now >= new Date(q.expires_at).getTime();
  const recover = async () => {
    const order = await browser().api.orders.detail(orderId, buyerId);
    return order?.payments.find((p) => p.quote_id === q.id && p.idempotency_key === key) ?? null;
  };
  const submit = useMutation({
    mutationFn: async () => {
      try {
        await verifyMethod();
      } catch (error) {
        // Keep prior payments recoverable after the method has been disabled.
        const existing = await recover();
        if (existing) return existing;
        throw error;
      }
      if (unknown) {
        const existing = await recover();
        if (existing) return existing;
      }
      if (q.method.kind === 'automated') {
        const result = await browser().api.payments.startOnline(q.id, key);
        const url = safeExternal(result.checkout_url);
        if (url) setOnline(url);
        return null;
      }
      if (q.method.requires_reference && normalizeReference(reference).length < 4)
        throw new Error('Escribe la referencia del pago.');
      let path = proof;
      if (file && !path) {
        const error = validateUpload(file);
        if (error) throw new Error(error);
        path = await browser().api.payments.uploadProof(
          buyerId,
          await file.arrayBuffer(),
          file.type,
          file.type === 'application/pdf'
            ? 'pdf'
            : file.type === 'image/png'
              ? 'png'
              : file.type === 'image/webp'
                ? 'webp'
                : 'jpg',
        );
        setProof(path);
      }
      if (q.method.requires_proof && !path) throw new Error('Adjunta el comprobante del pago.');
      try {
        const result = await browser().api.payments.submit({
          quoteId: q.id,
          reference: reference.trim() || null,
          proofPath: path,
          payer: { bank: bank.trim() || undefined },
          idempotencyKey: key,
        });
        if (result.error)
          throw new Error(
            result.error === 'quote_expired'
              ? 'El importe venció. Consulta una nueva cotización.'
              : 'Esta obligación ya fue pagada. Actualiza el pedido.',
          );
        return result;
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (code === 'network' || code === 'unknown') {
          try {
            const recovered = await recover();
            if (recovered) return recovered;
          } catch {}
          setUnknown(true);
        }
        throw e;
      }
    },
    onSuccess: async (p) => {
      if (p) setSent(p);
      else if (q.method.kind === 'automated') setUnknown(true);
    },
    onSettled: () => {
      locked.current = false;
    },
  });
  const check = useMutation({
    mutationFn: recover,
    onSuccess: (p) => {
      if (p) setSent(p);
      else setProblem('Aún no aparece un pago registrado. Puedes volver a comprobarlo o reintentar el mismo envío.');
    },
  });
  if (sent)
    return (
      <div className="payment-pending" role="status" data-testid="payment-sent">
        <Clock3 size={30} />
        <h2>{PAYMENT_RECORD_LABEL[sent.status]}</h2>
        <p>
          Pago {sent.number} · {currency(sent.amount, sent.currency)}
        </p>
        <p>
          {sent.status === 'confirmed'
            ? 'Tu pago está confirmado.'
            : 'Recibimos tu información. Confirmaremos el pago después de revisarlo.'}
        </p>
        <button className="button" onClick={() => onSent()}>
          Consultar estado
        </button>
        <Link prefetch={false} href={`/pedidos/${orderId}`}>Ver mi pedido</Link>
      </div>
    );
  const busy = submit.isPending || check.isPending;
  if (!methodAvailable)
    return (
      <div className="payment-pending" data-testid="payment-method-unavailable">
        <p role="status">
          {checkingMethod
            ? 'Comprobando el método de pago…'
            : 'Este método de pago no está disponible por ahora. Tu pedido se conserva.'}
        </p>
        {unknown && (
          <>
            <p>Comprueba el estado del pago que ya enviaste antes de continuar.</p>
            <button type="button" className="button secondary" disabled={busy} onClick={() => check.mutate()}>
              Comprobar pago
            </button>
            {(problem || check.isError) && <p className="error" role="alert">{problem || 'No pudimos comprobar el pago. Intenta de nuevo.'}</p>}
          </>
        )}
        <button type="button" className="button secondary" disabled={busy || checkingMethod} onClick={refreshMethods}>
          Actualizar métodos
        </button>
        {!unknown && <button type="button" className="text-button" disabled={busy} onClick={onBack}>Cambiar método</button>}
      </div>
    );
  return (
    <form
      method="post"
      className="commerce-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (locked.current || expired || !methodAvailable) return;
        locked.current = true;
        setProblem('');
        submit.mutate();
      }}
    >
      <div className="section-heading">
        <h2>{q.method.name}</h2>
        {!unknown && (
          <button type="button" className="text-button" disabled={busy} onClick={onBack}>
            Cambiar método
          </button>
        )}
      </div>
      <div className="quote-amount">
        <span>Importe a pagar</span>
        <strong>{currency(q.amount_due, q.currency)}</strong>
        <span>
          Base {money(q.base_usd)}
          {q.fee_usd ? ` · Comisión ${money(q.fee_usd)}` : ''}
        </span>
      </div>
      <p className="muted">
        Válido hasta{' '}
        {new Intl.DateTimeFormat('es-VE', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'America/Caracas',
        }).format(new Date(q.expires_at))}
      </p>
      {q.currency === 'VES' && (
        <p className="muted">
          {q.rate_source === 'bcv_official' ? 'Tasa oficial BCV' : 'Tasa de la cotización'} ·{' '}
          {q.rate_applied.toLocaleString('es-VE')} Bs. por USD · {date(q.rate_observed_at)}
        </p>
      )}
      {expired && (
        <p className="notice error" role="alert">
          El importe venció. Actualízalo antes de realizar el pago.
        </p>
      )}
      {Object.entries(q.method.instructions).some(([k, v]) => k !== 'nota' && typeof v === 'string') && (
        <section className="payment-bank">
          <div className="section-heading">
            <h2>Datos para pagar</h2>
            <button
              type="button"
              className="text-button"
              onClick={async () => {
                const text = Object.entries(q.method.instructions)
                  .filter(([k, v]) => k !== 'nota' && typeof v === 'string')
                  .map(([k, v]) => `${instructionLabels[k] ?? k}: ${v}`)
                  .join('\n');
                try {
                  await navigator.clipboard.writeText(text);
                  setCopyFeedback('Datos copiados.');
                } catch {
                  setCopyFeedback('No se pudo copiar. Puedes seleccionar los datos.');
                }
              }}
            >
              Copiar datos
            </button>
          </div>
          <p className="copy-feedback" role="status">
            {copyFeedback}
          </p>
          <dl className="payment-instructions">
            {Object.entries(q.method.instructions)
              .filter(([k, v]) => k !== 'nota' && typeof v === 'string')
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{instructionLabels[k] ?? k}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
          </dl>
        </section>
      )}
      {typeof q.method.instructions.nota === 'string' && <p>{q.method.instructions.nota}</p>}
      {q.method.kind === 'manual' && (
        <section className="payment-report">
          <h2>Reportar pago</h2>
          <div className="form-grid">
            <label>
              Referencia del pago
              <input
                name="reference"
                autoComplete="off"
                required={q.method.requires_reference}
                disabled={busy || unknown}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={120}
              />
            </label>
            <label>
              Banco de origen (opcional)
              <input value={bank} disabled={busy || unknown} maxLength={80} onChange={(e) => setBank(e.target.value)} />
            </label>
          </div>
          <label className="proof-picker">
            <span>Comprobante{!q.method.requires_proof ? ' (opcional)' : ''}</span>
            <span className="proof-filename">{file ? file.name : 'Seleccionar archivo'}</span>
            <input
              type="file"
              className="proof-input"
              aria-label={`Comprobante${!q.method.requires_proof ? ' (opcional)' : ''}`}

              accept="image/jpeg,image/png,image/webp,application/pdf"
              disabled={busy || unknown}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                const error = f ? validateUpload(f) : null;
                setProblem(error ?? '');
                setFile(error ? null : f);
                setProof(null);
              }}
            />
          </label>
          <p className="muted">JPG, PNG, WebP o PDF. Máximo 5 MB.</p>
        </section>
      )}
      {(problem || submit.isError) && (
        <p className="error" role="alert">
          {problem || submit.error?.message}
        </p>
      )}
      {check.isError && (
        <p className="error" role="alert">
          No pudimos comprobar el pago. Intenta de nuevo.
        </p>
      )}
      {unknown && (
        <>
          <p className="notice">Comprueba el estado antes de enviar otro pago o cambiar de método.</p>
          <button type="button" className="button secondary" disabled={busy} onClick={() => check.mutate()}>
            Comprobar pago
          </button>
        </>
      )}
      {online && (
        <a className="button" href={online} target="_blank" rel="noopener noreferrer">
          Continuar con el proveedor
        </a>
      )}
      {!expired && (
        <button className="button" disabled={busy}>
          {submit.isPending
            ? 'Enviando…'
            : q.method.kind === 'automated'
              ? 'Iniciar pago en línea'
              : unknown
                ? 'Reintentar el mismo envío'
                : 'Ya pagué, enviar para verificar'}
        </button>
      )}
      {expired && !unknown && (
        <button type="button" className="button" onClick={onBack}>
          Actualizar importe
        </button>
      )}
    </form>
  );
}
