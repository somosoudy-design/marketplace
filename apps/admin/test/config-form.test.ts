import { describe, it, expect } from 'vitest';
import {
  fieldText,
  fromForm,
  toForm,
  methodDataError,
  durationText,
  sameField,
  type FieldDef,
} from '../src/lib/config-form';
const fees: FieldDef[] = [
  { key: 'method', type: 'select', label: 'Método', required: true, options: [{ label: 'Domicilio', value: 'one' }] },
  { key: 'base', type: 'decimal', label: 'Base', required: true },
  { key: 'max_weight_kg', type: 'decimal', label: 'Peso máximo', nullable: true },
  { key: 'days', type: 'int', label: 'Días', required: true },
  { key: 'active', type: 'toggle', label: 'Activo' },
];
const draft = toForm(fees, { method: 'one', base: '0,50', days: 2, active: false });
describe('Tarifas, condiciones y datos de cobro', () => {
  it('mantiene los importes y el estado inactivo', () => {
    expect(fromForm(fees, draft, true)).toEqual({
      error: null,
      values: { method: 'one', base: '0.50', max_weight_kg: null, days: 2, active: false },
    });
    expect(sameField(fees[1]!, 0.5, '0.50')).toBe(true);
    expect(sameField(fees[1]!, null, 0)).toBe(false);
  });
  it.each([
    ['method', ''],
    ['method', 'eliminado'],
    ['base', ''],
    ['base', '-3'],
    ['base', '1,2.5'],
    ['base', '2e1'],
    ['days', '5,5'],
    ['max_weight_kg', '0'],
    ['max_weight_kg', '1000000'],
  ])('evita enviar %s con %s', (key, value) => {
    expect(fromForm(fees, { ...draft, [key]: value }, true).key).toBe(key);
  });
  it('el texto de la revisión conserva la diferencia entre ausencia y cero', () => {
    expect(fieldText(fees[1]!, 0)).toBe('0');
    expect(fieldText(fees[1]!, null)).toBe('Sin definir');
    expect(fieldText(fees[0]!, 'one')).toBe('Domicilio');
  });
  it('muestra la duración sin perder minutos', () => {
    expect([5, 60, 90, 125, 4320].map(durationText)).toEqual(['5 min', '1 h', '1 h 30 min', '2 h 5 min', '72 h']);
  });
  it('no permite sobrescribir datos duplicados ni activar sin información', () => {
    expect(
      methodDataError(
        [
          { k: 'Banco', v: 'Local' },
          { k: ' banco ', v: 'Otro' },
        ],
        true,
      ),
    ).toMatch(/repite/);
    expect(methodDataError([{ k: '', v: 'vacío' }], false)).toMatch(/Completa/);
    expect(methodDataError([], true)).toMatch(/datos/);
    expect(methodDataError([], false)).toBeNull();
    expect(methodDataError([{ k: 'Titular', v: 'Prueba' }], true)).toBeNull();
  });
});
