import { MODERATION_LABEL } from '@kora/core';
type Row = Record<string, unknown>;
function record(value: unknown): Row | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Row) : undefined;
}
function count(v: unknown) {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
}
function amount(v: unknown) {
  return typeof v === 'number' && Number.isSafeInteger(Math.round(v * 100)) && Math.round(v * 100) / 100 === v
    ? v
    : null;
}
function date(value: unknown) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null;
}
function rateInfo(value: unknown) {
  const r = record(value);
  if (!r || (r.pair !== undefined && r.pair !== 'USD/VES')) return null;
  if (r.available === false) return { available: false } as const;
  const time = date(r.observed_at);
  if (
    r.available !== true ||
    !time ||
    typeof r.source !== 'string' ||
    !r.source.trim() ||
    typeof r.rate !== 'number' ||
    !Number.isFinite(r.rate) ||
    r.rate <= 0
  )
    return null;
  return {
    available: true,
    rate: r.rate,
    time,
    source: r.source,
    manual: r.is_manual === true,
    fallback: r.is_fallback === true,
  } as const;
}
function requireRow(v: unknown) {
  const row = record(v);
  if (!row) throw new Error('No se pudo comprobar el resumen. Vuelve a consultarlo.');
  return row;
}
export function adminOverview(v: unknown) {
  const d = requireRow(v);
  const escalated = count(d.claims_escalated),
    claims = count(d.claims_open);
  const consistent = claims !== null && escalated !== null && escalated <= claims;
  return {
    payments: count(d.payments_pending),
    moderation: count(d.products_pending),
    claims: consistent ? claims : null,
    escalated: consistent ? escalated : null,
    overdue: count(d.overdue_installments),
    stores: count(d.stores_pending),
    closures: count(d.deletion_requests),
    today: count(d.orders_today),
    open: count(d.orders_open),
    sales: amount(d.gmv_30d_usd),
    collected: amount(d.collected_30d_usd),
    revenue: amount(d.platform_revenue_usd),
    payable: amount(d.seller_payable_usd),
    refunds: amount(d.refunds_due_usd),
    rate: rateInfo(d.rate),
  };
}
export function sellerOverview(v: unknown) {
  const d = requireRow(v),
    b = record(d.balance);
  // PostgreSQL's jsonb_object_agg returns null for an empty catalog. A
  // missing/malformed field is not a confirmed empty catalog.
  const products = d.products === null ? {} : record(d.products);
  const catalog = Object.entries(MODERATION_LABEL).map(([key, label]) => ({
    key,
    label,
    count: !products ? null : Object.hasOwn(products, key) ? count(products[key]) : 0,
  }));
  const scheduled = amount(b?.scheduled_usd);
  return {
    prepare: count(d.to_prepare),
    transit: count(d.in_transit),
    stock: count(d.low_stock),
    claims: count(d.claims_open),
    sales: amount(d.sales_30d_usd),
    units: count(d.units_30d),
    available: amount(b?.available_usd),
    scheduled: scheduled !== null && scheduled >= 0 ? scheduled : null,
    pending: amount(b?.pending_usd),
    catalog,
  };
}
export function pushOverview(v: unknown) {
  const d = requireRow(v);
  const data = {
    devices: count(d.devices),
    sent: count(d.sent_24h),
    failed: count(d.failed_24h),
    confirmed: count(d.confirmed_24h),
    rejected: count(d.rejected_24h),
    stuck: count(d.stuck),
    denied: date(d.credentials_error),
  };
  if (
    data.devices === null ||
    data.sent === null ||
    data.failed === null ||
    data.confirmed === null ||
    data.stuck === null ||
    (d.credentials_error != null && data.denied === null) ||
    (d.rejected_24h !== undefined && data.rejected === null)
  )
    throw new Error('Respuesta incompleta.');
  return data;
}
export const deliveryQueues = {
  prepare: ['received', 'confirmed', 'preparing'],
  transit: ['dispatched', 'in_transit'],
};
export function inQueue(status: string, queue: keyof typeof deliveryQueues | '') {
  return !queue || deliveryQueues[queue].includes(status);
}
