import { describe, expect, it } from 'vitest';
import { addressDraft, changeRegion, cityOptions, deliveryPhone } from '../src/buyer-address';
import { addressSchema } from '../src/validation';

describe('Datos de entrega', () => {
  it('la primera es principal y las opcionales ausentes no se imprimen como null', () => {
    const first = addressDraft(undefined, true);
    expect(first.is_default).toBe(true);
    expect(addressDraft({ ...first, municipality: null, reference: null, id_document: null })).toEqual(first);
  });
  it('respeta lo completado automáticamente y limpia la localidad solo al cambiar de estado', () => {
    const draft = { ...addressDraft(), city: 'Caracas', municipality: 'Libertador', phone: '0412 000 1122' };
    const filled = changeRegion(draft, 'A');
    expect(filled.city).toBe(draft.city);
    expect(changeRegion(filled, 'A')).toEqual(filled);
    expect(changeRegion(filled, 'G')).toMatchObject({ municipality: '', city: '', phone: draft.phone });
  });
  it('sugiere ciudades sin importar tildes, antepone prefijos y permite escribir otra', () => {
    const list = ['San José', 'Mérida', 'José Félix', 'José María'].map((name) => ({ name }));
    expect(cityOptions(list, '')).toEqual(list);
    expect(cityOptions(list, 'josé', 2)).toEqual(list.slice(2));
    expect(cityOptions(list, 'MERI')).toEqual([list[1]]);
    expect(cityOptions(list, 'merida')).toEqual([]);
    expect(cityOptions(list, 'Otra')).toEqual([]);
  });
  it('permite pegar un teléfono válido sin corregir números, textos o prefijos erróneos', () => {
    expect(deliveryPhone(' +58 (412) 123 45 67 ')).toBe('+584121234567');
    expect(deliveryPhone('0412 123 4567')).toBe('0412 123 4567');
    expect(deliveryPhone('0412 123 4567 ext. 1')).toContain('ext');
    const ok = {
      ...addressDraft(),
      recipient: 'Ana Pérez',
      city: 'Valencia',
      line1: 'Casa de ejemplo 3',
      region_code: 'G',
    };
    for (const phone of ['04', '1234567', '+1 (412) 123-4567', '0412 a1234567'])
      expect(addressSchema.safeParse({ ...ok, phone: deliveryPhone(phone) }).success).toBe(false);
  });
});
