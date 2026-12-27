import { describe, expect, it } from 'vitest';
import { adminOverview, sellerOverview, inQueue, pushOverview } from '../src/lib/overview';

describe('Resumen operativo', () => {
  it('distingue cero de una lectura incompleta y conserva saldos negativos', () => {
    const d = adminOverview({
      orders_open: 0,
      seller_payable_usd: -12.34,
      payments_pending: '2',
      orders_today: -3,
      gmv_30d_usd: 0,
      platform_revenue_usd: 4.255,
    });
    expect(d).toMatchObject({
      open: 0,
      payable: -12.34,
      payments: null,
      today: null,
      sales: 0,
      revenue: null,
      claims: null,
      rate: null,
    });
    expect(() => adminOverview(null)).toThrow();
    expect(() => sellerOverview([])).toThrow();
    expect(sellerOverview({ balance: { available_usd: -5, scheduled_usd: -1 }, units_30d: 2.4 })).toMatchObject({
      available: -5,
      scheduled: null,
      pending: null,
      units: null,
    });
  });
  it('los casos escalados son un subconjunto del total abierto', () => {
    expect(adminOverview({ claims_open: 2, claims_escalated: 1 })).toMatchObject({ claims: 2, escalated: 1 });
    expect(adminOverview({ claims_open: 0, claims_escalated: 1 })).toMatchObject({ claims: null, escalated: null });
  });
  it('oculta una tasa antigua, inválida o de otro par', () => {
    const r = {
      available: true,
      pair: 'USD/VES',
      source: 'manual',
      rate: 15.3799,
      is_manual: true,
      observed_at: '2026-12-26T17:30:00Z',
    };
    expect(adminOverview({ rate: r }).rate).toMatchObject({ rate: r.rate, time: r.observed_at, manual: true });
    expect(adminOverview({ rate: { available: false, last: r } }).rate).toEqual({ available: false });
    for (const delta of [{ pair: 'USD/USDT' }, { rate: 0 }, { observed_at: 'mal' }, { rate: NaN }, { source: null }]) {
      expect(adminOverview({ rate: { ...r, ...delta } }).rate).toBeNull();
    }
  });
  it('respeta los catálogos vacíos y descarta un conteo que no se recibió', () => {
    expect(sellerOverview({ products: null }).catalog.every((row) => row.count === 0)).toBe(true);
    for (const x of [undefined, '', [], 0])
      expect(sellerOverview({ products: x }).catalog.every((row) => row.count === null)).toBe(true);
    const items = sellerOverview({ products: { published: 23, pending: -2 } }).catalog;
    expect(items.find((s) => s.key === 'published')?.count).toBe(23);
    expect(items.find((s) => s.key === 'pending')?.count).toBeNull();
    expect(items.find((s) => s.key === 'in_review')?.count).toBe(0);
  });
  it('usa las mismas etapas de entrega que el resumen del servidor', () => {
    const stages = [
      'received',
      'confirmed',
      'preparing',
      'dispatched',
      'in_transit',
      'customs',
      'delivered',
      'cancelled',
    ];
    expect(stages.filter((s) => inQueue(s, 'prepare'))).toEqual(stages.slice(0, 3));
    expect(stages.filter((s) => inQueue(s, 'transit'))).toEqual(stages.slice(3, 5));
    expect(stages.filter((s) => inQueue(s, ''))).toEqual(stages);
  });
  it('no equipara dispositivos y envíos con aceptación del proveedor', () => {
    const status = {
      devices: 3,
      sent_24h: 4,
      failed_24h: 1,
      confirmed_24h: 2,
      rejected_24h: 1,
      stuck: 0,
      credentials_error: null,
    };
    expect(pushOverview(status)).toMatchObject({
      devices: 3,
      sent: 4,
      failed: 1,
      confirmed: 2,
      rejected: 1,
      denied: null,
    });
    for (const delta of [{ failed_24h: -1 }, { stuck: NaN }, { credentials_error: 'sin fecha' }]) {
      expect(() => pushOverview({ ...status, ...delta })).toThrow();
    }
  });
});
