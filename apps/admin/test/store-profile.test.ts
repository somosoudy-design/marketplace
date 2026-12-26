import { describe, it, expect } from 'vitest';
import type { StoreRow } from '../src/lib/store';
import { compareProfile, profileFields, profilePatch } from '../src/lib/store-profile';

const base: StoreRow = {
  id: 'test',
  name: 'Comercio',
  slug: 'comercio',
  updated_at: '2026-01-01',
  accent: 'jade',
  contact_email: 'demo@example.com',
  policies: { returns: '15 días', warranty: 'Un año', courier: 'Otro dato' },
  logo_path: null,
  cover_path: null,
  shipping_info: null,
  tagline: null,
  description: 'Texto',
  rating_avg: null,
  rating_count: 0,
  is_demo: true,
  status: 'active',
  kind: 'seller',
};
const initial = profileFields(base);
describe('Cambios del perfil', () => {
  it('envía solo lo editado y conserva otras políticas', () => {
    expect(profilePatch(base, { ...initial, name: ' Comercio  ' })).toEqual({});
    expect(
      profilePatch(base, { ...initial, description: '', contact_email: '', returns: '', warranty: 'Dos años' }),
    ).toEqual({
      description: null,
      contact_email: null,
      policies: { warranty: 'Dos años', courier: 'Otro dato' },
    });
    expect(base.policies?.returns).toBe('15 días');
  });
  it('mantiene los cambios ajenos sin duplicar una misma edición', () => {
    const current = { ...base, name: 'Otro', tagline: 'Hola', policies: { ...base.policies, warranty: 'Dos años' } };
    const check = compareProfile(base, { ...initial, description: 'Otro texto', tagline: 'Hola' }, {}, current);
    expect(check.ready).toBe(true);
    expect(check.next.warranty).toBe('Dos años');
    expect(check.next.name).toBe(current.name);
    expect(profilePatch(current, check.next)).toEqual({ description: 'Otro texto' });
  });
  it('exige una decisión para cada texto o foto en conflicto', () => {
    const draft = { ...initial, returns: '7 días', name: 'Mi nombre' };
    const current = {
      ...base,
      policies: { ...base.policies, returns: '10 días' },
      name: 'Nombre nuevo',
      logo_path: 'tienda/logo-2.png',
    };
    const first = compareProfile(base, draft, { logo: {} }, current);
    expect(first.ready).toBe(false);
    expect(first.conflicts.sort()).toEqual(['logo', 'name', 'returns']);
    const second = compareProfile(base, draft, { logo: {} }, current, {
      logo: 'current',
      name: 'current',
      returns: 'local',
    });
    expect(second.ready).toBe(true);
    expect(second.discard).toEqual(['logo']);
    expect(second.next.name).toBe('Nombre nuevo');
    expect(second.next.returns).toBe('7 días');
  });
  it('no aplica datos a otra tienda', () => {
    expect(() => compareProfile(base, initial, {}, { ...base, id: 'otra' })).toThrow(/tienda/);
  });
});
