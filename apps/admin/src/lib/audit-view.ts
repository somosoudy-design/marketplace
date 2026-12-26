/** Public-facing names within the admin audit view. The activity list never
 * loads the audit payload. On demand, only structured change summaries leave
 * the detail query. Do not cache payment instructions or arbitrary notes. */
export const auditSections = [
  ['Pedidos', 'order', 'orders', 'payment_obligations'],
  ['Pagos', 'payment', 'payments', 'payment_quotes', 'refunds'],
  ['Tiendas', 'store', 'stores', 'store_members'],
  ['Productos', 'product', 'products', 'product_variants', 'product_variant_images', 'product_costs', 'variant_costs'],
  ['Reclamos', 'claim', 'claims', 'claim_messages'],
  ['Opiniones y preguntas', 'reviews', 'product_questions', 'ugc_reports'],
  ['Entregas y lotes', 'cargo_batch', 'cargo_batches', 'fulfillments'],
  ['Liquidaciones', 'payout', 'payouts'],
  ['Usuarios y permisos', 'user', 'users', 'user_roles', 'account_deletion', 'profiles'],
  ['Tasas', 'rate_policies', 'exchange_rates', 'pricing_snapshots'],
  ['Métodos de pago', 'payment_methods'],
  ['Comisiones y cuotas', 'commission_rules', 'installment_plans'],
  [
    'Tarifas y zonas',
    'shipping_rates',
    'shipping_zones',
    'pickup_points',
    'lead_time_rules',
    'shipping_methods',
    'carriers',
  ],
  ['Parámetros', 'app_settings'],
  ['Contenido', 'collections', 'banners', 'categories'],
] as const;
export const auditActions: Record<string, string> = {
  insert: 'Creación',
  update: 'Actualización',
  delete: 'Eliminación',
  place: 'Creación de pedido',
  cancel: 'Cancelación',
  review: 'Revisión',
  review_payment: 'Revisión de pago',
  approve: 'Aprobación',
  reject: 'Rechazo',
  refund: 'Reembolso',
  refund_item: 'Reembolso de artículo',
  moderate: 'Moderación',
  delete_suspended: 'Eliminación de producto suspendido',
  publish_import: 'Publicación importada',
  batch_step: 'Actualización de lote',
  add_member: 'Invitación a tienda',
  adjustment: 'Ajuste de saldo',
  request: 'Solicitud',
  'question.hide': 'Ocultar pregunta',
  'question.publish': 'Publicar pregunta',
  'question.answer': 'Responder pregunta',
  'review.reply': 'Responder opinión',
};
const statusNames: Record<string, string> = {
  pending: 'Pendiente',
  published: 'Publicado',
  in_review: 'En revisión',
  rejected: 'Rechazado',
  approved: 'Aprobado',
  suspended: 'Suspendido',
  active: 'Activo',
  inactive: 'Inactivo',
  dispatched: 'Despachado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
  shipped: 'Enviado',
  paid: 'Pagado',
  unpaid: 'Por pagar',
  partially_paid: 'Pago parcial',
  open: 'Abierto',
  closed: 'Cerrado',
  resolved: 'Resuelto',
  hidden: 'Oculto',
  full: 'Pago completo',
  live: 'Operativo',
  on_order: 'Por encargo',
  available: 'Disponible',
};
const roles: Record<string, string> = {
  admin: 'Administración',
  seller: 'Vendedor',
  owner: 'Propietario',
  super_admin: 'Administración',
  buyer: 'Comprador',
  service_role: 'Sistema',
  authenticated: 'Cuenta con sesión',
  anon: 'Visita sin sesión',
  staff: 'Equipo',
  system: 'Sistema',
};
const fields: Record<string, string> = {
  step: 'Etapa',
  skipped: 'Omitidos',
  updated: 'Actualizados',
  total: 'Total',
  plan: 'Modalidad',
  status: 'Estado',
  payment_status: 'Pago',
  amount: 'Importe',
  amount_usd: 'Importe en USD',
  paid_usd: 'Pagado en USD',
  total_usd: 'Total en USD',
  refunded_usd: 'Reembolso en USD',
  enabled: 'Disponible',
  active: 'Activo',
  is_demo: 'De muestra',
  is_public: 'Público',
  stock: 'Existencias',
  sort: 'Orden',
  quantity: 'Cantidad',
  moderation_status: 'Moderación',
  integration_status: 'Integración',
  requires_proof: 'Pide comprobante',
  requires_reference: 'Pide referencia',
  fee_pct: 'Comisión (%)',
  rate_pct: 'Porcentaje',
  price_usd: 'Precio en USD',
  base_usd: 'Base en USD',
  per_kg_usd: 'Por kg en USD',
  min_days: 'Días mínimos',
  max_days: 'Días máximos',
  instructions: 'Datos de cobro',
  value: 'Valor de configuración',
  note: 'Nota',
  reason: 'Motivo',
  memo: 'Nota interna',
  description: 'Descripción',
  name: 'Nombre',
  title: 'Título',
  role: 'Permiso',
  new: 'Alta del registro',
  old: 'Baja del registro',
  currency: 'Moneda',
  origin: 'Origen',
};
export const actorLabel = (role: string | null, hasId: boolean) =>
  role && Object.hasOwn(roles, role) ? roles[role]! : hasId ? 'Cuenta' : 'Sistema';
export function auditEntity(entity: string) {
  return (
    auditSections.find((group) => group.slice(1).some((key) => key === entity))?.[0] ?? entity.replaceAll('_', ' ')
  );
}
export function auditAction(action: string) {
  return Object.hasOwn(auditActions, action) ? auditActions[action]! : action.replace(/[._]+/g, ' ');
}
export function actionFilter(text: string) {
  const normalize = (v: string) => v.toLowerCase().trim().normalize('NFD').replace(/\p{M}/gu, '');
  if (!normalize(text)) return '';
  const found = Object.entries(auditActions).find(([, v]) => normalize(v) === normalize(text));
  return found?.[0] ?? text.trim();
}
export type AuditChange = { label: string; before?: string; after: string; hidden?: boolean };
const hidden = 'Dato reservado';
const visibleNumber =
  /^(skipped|updated|total|stock|sort|amount|quantity|fee_pct|rate_pct|min_days|max_days|amount_usd|price_usd|paid_usd|refunded_usd|total_usd|base_usd|per_kg_usd)$/;
function safeValue(key: string, value: unknown): string {
  if (value === null) return 'Sin valor';
  if (value === true || value === false) return value ? 'Sí' : 'No';
  if (
    visibleNumber.test(key) &&
    /^-?\d{1,12}(\.\d{1,8})?$/.test(String(value)) &&
    (typeof value === 'number' || typeof value === 'string')
  )
    return String(value).replace('.', ',');
  if (typeof value === 'string') {
    if (key === 'currency' && ['VES', 'USD', 'USDT'].includes(value)) return value;
    if (key === 'role' && Object.hasOwn(roles, value)) return roles[value]!;
    if (
      ['step', 'status', 'moderation_status', 'payment_status', 'plan', 'integration_status'].includes(key) &&
      Object.hasOwn(statusNames, value)
    )
      return statusNames[value]!;
  }
  return hidden;
}
export function auditChanges(data: unknown): AuditChange[] {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const result: AuditChange[] = [];
  for (const [key, value] of Object.entries(data)) {
    if ((key === 'old' || key === 'new') && value && typeof value === 'object' && !Array.isArray(value)) {
      result.push({ label: fields[key]!, after: 'Registro completo reservado', hidden: true });
      continue;
    }
    const label = Object.hasOwn(fields, key) ? fields[key]! : 'Otro campo';
    const changes =
      value && typeof value === 'object' && !Array.isArray(value) && Object.hasOwn(value, 'to')
        ? (value as { from?: unknown; to: unknown })
        : null;
    const before = changes && Object.hasOwn(changes, 'from') ? safeValue(key, changes.from) : undefined;
    const after = safeValue(key, changes ? changes.to : value);
    if (before === hidden || after === hidden) result.push({ label, after: hidden, hidden: true });
    else result.push({ label, before, after });
  }
  return result;
}
export function auditDay(date: string, end = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const stamp = Date.parse(date + 'T00:00:00-04:00');
  return Number.isFinite(stamp) ? new Date(stamp + (end ? 86400000 : 0)).toISOString() : null;
}
