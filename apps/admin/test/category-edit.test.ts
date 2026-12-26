import { describe, it, expect } from 'vitest';
import type { Category } from '@kora/api';
import { categorySymbol, knownCategorySymbol } from '@kora/design-tokens';
import { categoryTree, draftFor, validateCategory, linkFrom } from '../src/lib/category-edit';

const audio: Category = {
  id: 'audio',
  slug: 'audio',
  name: 'Audio',
  sort: 1,
  icon: 'headphones',
  tone: 'sage',
  active: true,
  parent_id: null,
  created_at: '2026-01-01',
  risk_level: 'low',
  requires_review: false,
};
const child = { ...audio, id: 'child', name: 'Audífonos', slug: 'audifonos', parent_id: 'audio', sort: 0 };
describe('Categorías de la tienda', () => {
  it('sugiere enlaces legibles sin alterar los compartidos al renombrar', () => {
    expect(linkFrom('  Cámaras & vídeo / sesión   ')).toBe('camaras-video-sesion');
    const edit = validateCategory({ ...draftFor(audio, 1), name: 'Nuevo audio' }, audio, [audio]);
    expect(edit.ok).toBe(true);
    expect(edit.linkChanged).toBe(false);
    expect(edit.value.slug).toBe('audio');
    expect(validateCategory({ ...draftFor(null, 1), name: 'Áudio' }, null, [audio]).errors.slug).toMatch(/existe/);
  });
  it('rechaza orden fraccionario, enlaces inválidos y reasignaciones circulares', () => {
    const draft = draftFor(audio, 1);
    for (const sort of ['', '1.2', '0x20', '2147483648'])
      expect(validateCategory({ ...draft, sort }, audio, [audio]).errors.sort).toBeTruthy();
    for (const slug of ['*', 'a', 'x'.repeat(61)])
      expect(validateCategory({ ...draft, slug }, audio, [audio]).errors.slug).toBeTruthy();
    expect(validateCategory({ ...draft, parent_id: child.id }, audio, [audio, child]).ok).toBe(false);
  });
  it('ordena juntas las familias y evita repetir registros dañados', () => {
    expect(categoryTree([child, audio], '').map((x) => x.cat.id)).toEqual(['audio', 'child']);
    expect(categoryTree([child, audio], 'audifonos').map((x) => x.cat.id)).toEqual(['child']);
    expect(categoryTree([child, { ...audio, parent_id: 'child' }], '')).toHaveLength(2);
  });
  it('respeta el icono configurado y ofrece alternativas para los heredados', () => {
    expect(categorySymbol('camera', 'audio')).toBe('camera');
    expect(categorySymbol(null, 'audio')).toBe('headphones');
    expect(knownCategorySymbol('toString')).toBe(false);
    expect(categorySymbol('otro', 'otra')).toBe('shopping-bag');
  });
});
