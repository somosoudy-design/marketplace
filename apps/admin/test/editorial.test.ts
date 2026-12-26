import { it, describe, expect } from 'vitest';
import {
  arrange,
  emptyDraft,
  inspectDraft,
  moveItem,
  sectionSlug,
  sectionState,
  venezuelaTime,
  toInstant,
  visibleCard,
  type EditorialCard,
  type Collection,
} from '../src/lib/editorial';
const entry: Collection = {
  id: 'a',
  title: 'Colección',
  slug: 'coleccion',
  subtitle: null,
  tone: 'mist',
  active: true,
  sort: 1,
  starts_at: '2026-07-14T04:00:47.300Z',
  ends_at: null,
  collection_products: [{ count: 2 }],
};
const base = emptyDraft([entry], entry, [
  { product_id: 'p1', sort: 3 },
  { product_id: 'p2', sort: 8 },
]);
describe('Programar contenido', () => {
  it('muestra medianoche de Caracas y conserva segundos y milisegundos si solo cambia el nombre', () => {
    expect(venezuelaTime(entry.starts_at)).toBe('2026-07-14T00:00');
    expect(inspectDraft(base).dirty).toBe(false);
    expect(inspectDraft({ ...base, title: 'Otro título' }).values).toEqual({ title: 'Otro título' });
    expect(toInstant('2026-12-31T23:59', null)).toBe('2027-01-01T03:59:00.000Z');
  });
  it('valida fechas y horas imposibles', () => {
    expect(toInstant('2026-02-31T11:20', null)).toBeUndefined();
    expect(toInstant('2026-03-10T32:10', null)).toBeUndefined();
    expect(inspectDraft({ ...base, ends: '2026-07-14T00:00' }).valid).toBe(false);
    expect(inspectDraft({ ...base, ends: '2026-07-14T00:01' }).valid).toBe(true);
    expect(inspectDraft({ ...base, starts: '' }).values).toEqual({ starts_at: null });
  });
  it('distingue activación y calendario, sin prometer portada ni visibilidad de borradores', () => {
    const start = Date.parse(entry.starts_at!);
    expect(sectionState(entry, start - 1).label).toBe('Programada');
    expect(sectionState(entry, start).label).toBe('Activa');
    expect(sectionState({ ...entry, ends_at: entry.starts_at }, start).label).toBe('Finalizada');
    expect(sectionState({ ...entry, active: false }, start).label).toBe('Oculta');
    expect(visibleCard({ moderation_status: 'published', store_status: 'inactive' } as EditorialCard)).toBe(false);
    expect(sectionSlug('  💡 ¡Música y + Más! ')).toBe('musica-y-mas');
  });
});
describe('Cambiar posiciones sin reescribir toda la lista', () => {
  const rows = [
    { id: 'a', sort: 1 },
    { id: 'b', sort: 3 },
    { id: 'c', sort: 5 },
  ];
  it('quitar un producto deja posiciones intactas', () => {
    expect(arrange(rows, ['a', 'c'])).toEqual({ missing: [rows[1]], changes: [], added: [] });
  });
  it('añadir después de retirar evita colisionar con una posición existente', () => {
    expect(arrange(rows, ['b', 'c', 'd'])).toEqual({ missing: [rows[0]], changes: [], added: [{ id: 'd', sort: 6 }] });
  });
  it('solo escribe las posiciones que cambian', () => {
    expect(arrange(rows, moveItem(['a', 'b', 'c'], 1, -1)).changes).toEqual([
      { id: 'b', before: 3, after: 1 },
      { id: 'a', before: 1, after: 3 },
    ]);
    expect(inspectDraft({ ...base, ids: ['p2', 'p1'] }).actions).toBe(2);
  });
  it('impide duplicados y corrige empates al mover', () => {
    expect(() => arrange(rows, ['a', 'a'])).toThrow();
    expect(
      arrange(
        [
          { id: 'a', sort: 0 },
          { id: 'b', sort: 0 },
        ],
        ['b', 'a'],
      ).changes,
    ).toEqual([{ id: 'a', before: 0, after: 1 }]);
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
  });
});
