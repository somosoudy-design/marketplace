import { it, describe, expect } from 'vitest';
import { DEFAULTS, displayRanking, inspectRanking } from '../src/lib/ranking';
describe('Recomendaciones', () => {
  const initial = displayRanking({});
  it('interpreta coma y punto sin cambiar valores ausentes', () => {
    const base = { freshness: 0.75 };
    const form = displayRanking(base);
    expect(inspectRanking(base, { ...form, freshness: '0.750' }).dirty).toBe(false);
    const next = inspectRanking(base, { ...form, affinity: '2,5' });
    expect(next.value).toEqual({ freshness: 0.75, affinity: 2.5 });
    expect(next.lines).toEqual([{ label: 'Afinidad con sus intereses', before: '3', after: '2,5' }]);
  });
  it('devuelve solo cambios al restaurar', () => {
    const change = inspectRanking({ popularity: 7 }, displayRanking(DEFAULTS));
    expect(change.value).toEqual({ popularity: 1.5 });
    expect(change.defaults).toBe(true);
    expect(change.dirty).toBe(true);
    expect(inspectRanking({}, initial).dirty).toBe(false);
  });
  it('rechaza entradas ambiguas, fracciones de producto y cantidades fuera del límite', () => {
    for (const input of ['1e0', '0xA', '-0', '', '0,0.1', 'Infinity', '10.01'])
      expect(inspectRanking({}, { ...initial, editorial: input }).valid).toBe(false);
    for (const input of ['1,2', '0', '41', 'NaN'])
      expect(inspectRanking({}, { ...initial, max_per_store: input }).valid).toBe(false);
    expect(inspectRanking({}, { ...initial, editorial: '0', max_per_category: '40' }).valid).toBe(true);
  });
});
