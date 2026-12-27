'use client';
import { useCallback, useSyncExternalStore } from 'react';
import type { SellerProductChanges, SellerReviewedPricing } from '@kora/api';
import { priceFromCost, type PriceBreakdown, type CostRule } from '@kora/core';
import { Badge, Button, Card, Field, Input, Notice, Select, Toggle } from '@/components/ui';
import { dateTime, money } from '@/lib/format';
import { pct } from '@/lib/pricing';

// "Costos y precio" of a product (docs/PRECIOS.md): purchase cost per variant, freight, logistics and margin when
// they differ from the rule, and whether the price follows the cost and the day's gap. The preview uses the shared
// core with the rule and the snapshot the database sends; saving goes through set_product_costs, which reprices.

const AMOUNT = /^\d{1,7}([.,]\d{1,2})?$/;
const n = (s: string) => s.trim().replace(',', '.');
const decimal = (x: unknown) => (x == null ? '' : String(Number(x)).replace('.', ','));
const amount = (value: string) => (value.trim() ? Number(n(value)) : null);
const SOURCES = { amazon: 'Amazon', proveedor: 'Proveedor', propio: 'Producción propia', otro: 'Otro' } as const;
type Source = keyof typeof SOURCES;

export interface ProductCostsDraft {
  source: string;
  url: string;
  freight: string;
  logistics: string;
  margin: string;
  auto: boolean;
  costs: Record<string, string>;
}

export const productCostsDraft = (d: SellerReviewedPricing): ProductCostsDraft => ({
  source: d.costs?.source ?? 'amazon',
  url: d.costs?.source_url ?? '',
  freight: decimal(d.costs?.freight_usd),
  logistics: decimal(d.costs?.logistics_usd),
  margin: decimal(d.costs?.margin_pct),
  auto: d.costs?.auto_price ?? true,
  costs: Object.fromEntries(d.variants.map((v) => [v.variant_id, decimal(v.cost_usd)])),
});

export function productCostsPatch(data: SellerReviewedPricing, draft: ProductCostsDraft): SellerProductChanges {
  const original = productCostsDraft(data);
  // A localized or zero-padded amount is not a new cost. The server reprices
  // the product on an explicit cost patch, so never send presentation edits.
  const costs: NonNullable<SellerProductChanges['costs']> = {};
  if (original.source !== draft.source) costs.source = draft.source;
  if (original.url.trim() !== draft.url.trim()) costs.source_url = draft.url.trim() || null;
  if (amount(original.freight) !== amount(draft.freight)) costs.freight_usd = amount(draft.freight);
  if (amount(original.logistics) !== amount(draft.logistics)) costs.logistics_usd = amount(draft.logistics);
  if (amount(original.margin) !== amount(draft.margin)) costs.margin_pct = amount(draft.margin);
  if (original.auto !== draft.auto) costs.auto_price = draft.auto;
  const variantCosts = data.variants.flatMap(({ variant_id }) => {
    const value = draft.costs[variant_id];
    if (value == null || amount(original.costs[variant_id]!) === amount(value)) return [];
    return [{ variant_id, cost_usd: amount(value) }];
  });
  return Object.keys(costs).length || variantCosts.length ? { costs, variantCosts } : {};
}

const costError = (value: string) => {
  if (!value.trim()) return null;
  if (!AMOUNT.test(value.trim()) || Number(n(value)) <= 0)
    return 'Usa un monto mayor que cero con hasta dos decimales.';
  if (Number(n(value)) > 1_000_000) return 'El costo máximo por unidad es de 1.000.000 USD.';
  return null;
};
function validSource(raw: string) {
  if (!raw.trim()) return true;
  try {
    const u = new URL(raw.trim());
    return (
      /^https?:\/\//.test(raw.trim()) &&
      ['http:', 'https:'].includes(u.protocol) &&
      !!u.hostname &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}
export function productCostsErrors(d: ProductCostsDraft) {
  return {
    url: !validSource(d.url) ? 'Usa un enlace completo de compra sin datos de acceso.' : null,
    freight: d.freight.trim() && !AMOUNT.test(d.freight.trim()) ? 'Monto en USD, hasta 2 decimales.' : null,
    logistics: d.logistics.trim() && !AMOUNT.test(d.logistics.trim()) ? 'Monto en USD, hasta 2 decimales.' : null,
    margin:
      d.margin.trim() && (!/^\d{1,3}([.,]\d{1,2})?$/.test(d.margin.trim()) || Number(n(d.margin)) > 500)
        ? 'Entre 0 y 500 %.'
        : null,
    costs: Object.values(d.costs).map(costError).find(Boolean) ?? null,
  };
}

function costRule(value: SellerReviewedPricing['rule']): CostRule | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { markup_pct, per_kg_usd, fixed_usd, round_to } = value;
  if (
    ![markup_pct, per_kg_usd, fixed_usd].every((v) => typeof v === 'number' && Number.isFinite(v)) ||
    !(round_to === null || (typeof round_to === 'number' && Number.isFinite(round_to)))
  )
    return null;
  return {
    markup_pct: markup_pct as number,
    per_kg_usd: per_kg_usd as number,
    fixed_usd: fixed_usd as number,
    round_to,
  };
}

function snapshotInForce(snapshot: SellerReviewedPricing['snapshot']) {
  const now = Date.now();
  return (
    !!snapshot &&
    [snapshot.bcv_rate, snapshot.usdt_ves_rate, snapshot.usd_usdt_rate ?? 1].every(
      (x) => x != null && Number.isFinite(Number(x)) && Number(x) > 0,
    ) &&
    Number.isFinite(Number(snapshot.gap_pct)) &&
    new Date(snapshot.taken_at).getTime() <= now &&
    new Date(snapshot.valid_until).getTime() > now
  );
}

// Stop displaying an old calculation even if the editor is left open overnight.
function useSnapshot(snapshot: SellerReviewedPricing['snapshot']) {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!snapshot) return () => {};
      const expires = new Date(snapshot.valid_until).getTime();
      const starts = new Date(snapshot.taken_at).getTime();
      let handle: number | undefined;
      const update = () => {
        if (handle !== undefined) window.clearTimeout(handle);
        const now = Date.now(),
          until = now < starts ? starts : expires;
        if (until > now) handle = window.setTimeout(update, Math.min(2147483000, until - now + 5));
        notify();
      };
      update();
      document.addEventListener('visibilitychange', update);
      return () => {
        if (handle !== undefined) window.clearTimeout(handle);
        document.removeEventListener('visibilitychange', update);
      };
    },
    [snapshot],
  );
  return useSyncExternalStore(
    subscribe,
    () => snapshotInForce(snapshot),
    () => false,
  )
    ? snapshot
    : null;
}

/** Controlled by the reviewed product form; costs never write separately from its revision. */
export function ProductCosts({
  data,
  weightKg,
  draft: d,
  onChange,
  onReviewed,
  reviewed,
}: {
  data: SellerReviewedPricing;
  weightKg: number | null;
  draft: ProductCostsDraft;
  onChange: (draft: ProductCostsDraft) => void;
  onReviewed: () => void;
  reviewed: boolean;
}) {
  const set = (patch: Partial<ProductCostsDraft>) => onChange({ ...d, ...patch });
  const snap = useSnapshot(data.snapshot);
  const rule = costRule(data.rule);
  const errors = productCostsErrors(d);
  const valid = Object.values(errors).every((e) => !e);
  const preview = (variantCost: string): PriceBreakdown | null => {
    if (
      !rule ||
      weightKg == null ||
      !Number.isFinite(weightKg) ||
      !variantCost.trim() ||
      costError(variantCost) ||
      errors.freight ||
      errors.logistics ||
      errors.margin
    )
      return null;
    return priceFromCost(
      {
        cost_usd: n(variantCost),
        weight_kg: weightKg,
        freight_usd: d.freight.trim() ? n(d.freight) : null,
        logistics_usd: d.logistics.trim() ? n(d.logistics) : null,
        margin_pct: d.margin.trim() ? n(d.margin) : null,
      },
      rule,
      snap
        ? { bcv: snap.bcv_rate, usdt_ves: snap.usdt_ves_rate, usd_usdt: snap.usd_usdt_rate }
        : { bcv: 1, usdt_ves: 1 },
    );
  };

  const freightHint =
    weightKg == null
      ? 'Revisa el peso para calcular el flete.'
      : rule
        ? `Por defecto se calculan ${String(weightKg).replace('.', ',')} kg a ${money(rule.per_kg_usd, 'USD')} por kg.`
        : 'Puedes indicar el flete por unidad.';
  const invalidShared = !!(errors.freight || errors.margin || errors.logistics);
  return (
    <Card
      id="product-costs"
      title="Costos y precio"
      actions={
        snap ? (
          <Badge tone="info">Brecha del día {pct(snap.gap_pct)}</Badge>
        ) : (
          <Badge tone="warning">Sin brecha vigente</Badge>
        )
      }
    >
      <div className="cost-editor" data-testid="product-costs">
        <p className="cost-help">
          Solo tu tienda y la administración ven los costos. Los cambios se guardan junto con el producto.
        </p>
        <div className="cost-origin">
          <Field label="Origen">
            <Select value={d.source} onChange={(e) => set({ source: e.target.value as Source })}>
              {Object.entries(SOURCES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Enlace de compra" error={errors.url}>
            <Input
              type="url"
              inputMode="url"
              value={d.url}
              onChange={(e) => set({ url: e.target.value })}
              placeholder="https://…"
              data-testid="costs-url"
            />
          </Field>
        </div>
        <div className="cost-parameters">
          <Field label="Flete por unidad (USD)" error={errors.freight} hint={freightHint}>
            <Input
              inputMode="decimal"
              className="tabular"
              value={d.freight}
              onChange={(e) => set({ freight: e.target.value })}
              data-testid="costs-freight"
            />
          </Field>
          <Field
            label="Gastos logísticos (USD)"
            error={errors.logistics}
            hint={rule ? `La regla aplica ${money(rule.fixed_usd, 'USD')} si lo dejas vacío.` : undefined}
          >
            <Input
              inputMode="decimal"
              className="tabular"
              value={d.logistics}
              onChange={(e) => set({ logistics: e.target.value })}
              data-testid="costs-logistics"
            />
          </Field>
          <Field
            label="Recargo sobre el costo (%)"
            error={errors.margin}
            hint={rule ? `La regla aplica ${pct(rule.markup_pct)} si lo dejas vacío.` : undefined}
          >
            <Input
              inputMode="decimal"
              className="tabular"
              value={d.margin}
              onChange={(e) => set({ margin: e.target.value })}
              data-testid="costs-margin"
            />
          </Field>
        </div>
        <div className="cost-mode">
          <div>
            <h3>Precio automático</h3>
            <p className="cost-help">
              {d.auto
                ? 'Al guardar los costos, se actualiza el precio de las variantes con costo y brecha vigente.'
                : 'El precio se mantiene manual. La sugerencia solo sirve de referencia.'}
            </p>
          </div>
          <span data-testid="costs-auto">
            <Toggle label="Precio automático por costo y brecha" checked={d.auto} onChange={(v) => set({ auto: v })} />
          </span>
        </div>
        {!rule ? (
          <Notice tone="warning">No pudimos leer la regla de precios. Las sugerencias quedan pendientes.</Notice>
        ) : !snap ? (
          <Notice tone="warning">
            Falta una brecha vigente para calcular el precio a tasa BCV. Puedes seguir revisando los costos.
          </Notice>
        ) : null}
        {data.variants.length === 0 && (
          <p className="cost-help" role="status">
            Todavía no hay variantes con datos de costos para revisar.
          </p>
        )}
        <div className="cost-lines">
          {data.variants.map((variant, i) => {
            const id = variant.variant_id,
              value = d.costs[id] ?? '',
              bad = costError(value);
            const b = preview(value);
            const label = variant.title?.trim() || 'Variante ' + (i + 1);
            const price = b && snap ? b : null;
            const problem = 'variant-cost-error-' + id;
            return (
              <section
                key={id}
                className="cost-line"
                aria-labelledby={'variant-cost-name-' + id}
                data-testid={'cost-row-' + id}
              >
                <header>
                  <h3 id={'variant-cost-name-' + id}>{label}</h3>
                  <span>
                    Precio actual <strong>{money(variant.price_usd, 'USD')}</strong>
                  </span>
                </header>
                <div className="cost-entry">
                  <label>
                    <span>Costo de compra (USD)</span>
                    <Input
                      inputMode="decimal"
                      className="tabular"
                      value={value}
                      placeholder="0,00"
                      aria-label={'Costo de compra (USD) de ' + label}
                      aria-invalid={!!bad || undefined}
                      aria-describedby={bad ? problem : undefined}
                      onChange={(e) => set({ costs: { ...d.costs, [id]: e.target.value } })}
                      data-testid={'costs-variant-' + label}
                    />
                  </label>
                  {bad && (
                    <p role="alert" id={problem} className="cost-error">
                      {bad}
                    </p>
                  )}
                  {price ? (
                    <div className="cost-estimate" role="status" aria-atomic="true">
                      <span>Sugerido a tasa BCV</span>
                      <strong data-testid={'costs-price-' + label}>{money(price.price_usd, 'USD')}</strong>
                    </div>
                  ) : null}
                </div>
                {b ? (
                  <dl className="cost-detail">
                    <div>
                      <dt>Costo total</dt>
                      <dd>{money(b.landed_usd, 'USD')}</dd>
                    </div>
                    <div>
                      <dt>Objetivo en divisas</dt>
                      <dd>{money(b.target_divisas_usd, 'USD')}</dd>
                    </div>
                    {price ? (
                      <>
                        <div>
                          <dt>Referencia en divisas</dt>
                          <dd>
                            {money(price.price_divisas_usd, 'USD')}
                            <small>{pct(price.divisas_discount_pct)} de descuento</small>
                          </dd>
                        </div>
                        <div>
                          <dt>Ganancia estimada</dt>
                          <dd>
                            {money(price.profit_usd, 'USD')}
                            <small>{pct(price.profit_pct)} de margen</small>
                          </dd>
                        </div>
                      </>
                    ) : null}
                  </dl>
                ) : !bad && rule ? (
                  <p className="cost-help">
                    {!value.trim()
                      ? 'Escribe el costo para ver el cálculo.'
                      : invalidShared
                        ? 'Corrige los importes comunes para ver el cálculo.'
                        : 'Revisa el peso del producto para ver el cálculo.'}
                  </p>
                ) : null}
              </section>
            );
          })}
        </div>
        {snap && (
          <p className="cost-help">
            Brecha calculada el {dateTime(snap.taken_at)} con dólar BCV a {money(snap.bcv_rate, 'VES')} y USDT a{' '}
            {money(snap.usdt_ves_rate, 'VES')}. Vigente hasta {dateTime(snap.valid_until)}.
          </p>
        )}
        <details className="cost-math">
          <summary>Cómo se calcula el precio</summary>
          <p>El costo total incluye compra, flete y gastos. El recargo sobre ese costo fija el objetivo en divisas.</p>
          <p>
            La sugerencia a tasa BCV aplica la brecha y el redondeo de la regla. La referencia en divisas muestra el
            ajuste base. El monto de Zelle o USDT depende del método y la tasa vigente al pagar.
          </p>
          <p>
            La ganancia estimada descuenta el costo total de lo que recibes en divisas. El margen indica qué porcentaje
            de ese ingreso representa la ganancia.
          </p>
        </details>
        <div className="cost-confirm">
          <Button onClick={onReviewed} disabled={!valid || weightKg == null} data-testid="costs-save">
            {reviewed ? 'Costos revisados' : 'Confirmar revisión de costos'}
          </Button>
          <p className="cost-help">Para aplicar los cambios, guarda la ficha del producto.</p>
        </div>
      </div>
    </Card>
  );
}
