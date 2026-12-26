import { describe, it, expect } from 'vitest';
import { auditEntity, auditAction, auditChanges, auditDay, actorLabel, actionFilter } from '../src/lib/audit-view';
describe('Historial de administración', () => {
  it('traduce operaciones de tablas y eventos', () => {
    expect(auditEntity('payment')).toBe('Pagos');
    expect(auditEntity('payments')).toBe('Pagos');
    expect(auditAction('update')).toBe('Actualización');
    expect(actionFilter('actualizacion')).toBe('update');
    expect(auditAction('unlisted_code')).toBe('unlisted code');
    expect(actorLabel(null, false)).toBe('Sistema');
  });
  it('mantiene cifras y estados, excluye contenido personal', () => {
    const summary = auditChanges({
      enabled: { from: false, to: true },
      instructions: { from: { name: 'Muestra privada' }, to: { name: 'Otra privada' } },
      note: 'Nota privada',
      total_usd: '25.90',
      nested: { store: 'Tienda privada' },
    });
    expect(JSON.stringify(summary)).not.toMatch(/privada/);
    expect(summary[0]).toEqual({ label: 'Disponible', before: 'No', after: 'Sí' });
    expect(summary[3]).toMatchObject({ after: '25,90' });
    expect(summary.filter((x) => x.hidden)).toHaveLength(3);
  });
  it('los nombres inesperados no inyectan datos en la vista', () => {
    expect(auditChanges(null)).toEqual([]);
    const data = JSON.parse(
      '{"constructor":"sensible","__proto__":{"from":"nombre","to":"secreto"},"amount":{"to":"transacción privada"}}',
    );
    const summary = auditChanges(data);
    expect(summary.every((x) => x.hidden)).toBe(true);
    expect(JSON.stringify(summary)).not.toMatch(/privada|__proto__|nombre|secreto|constructor/);
  });
  it('incluye el último día completo en hora venezolana', () => {
    expect(auditDay('2026-12-31')).toBe('2026-12-31T04:00:00.000Z');
    expect(auditDay('2026-12-31', true)).toBe('2027-01-01T04:00:00.000Z');
    expect(auditDay('')).toBeNull();
  });
});
