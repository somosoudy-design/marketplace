import { optionSwatchTone, variantSwatchLabel } from '@kora/core';
import { palette } from '@kora/design-tokens';

const fills = { black: palette.ink[900], white: palette.ink[0], gray: palette.ink[500], purple: palette.violet[400] };
// Only decorate exact names supplied as colors. Unknown finishes keep their
// original label, without an empty marker that looks like the white variant.
const named = new Map([
  ['borgoña', '#802441'], ['vinotinto', '#73213b'], ['azul', '#2c60bc'], ['azul marino', '#192d52'],
  ['rojo', '#ce2b37'], ['verde', '#308051'], ['rosa', '#ec97bc'], ['rosado', '#ec97bc'],
  ['naranja', '#ef7929'], ['amarillo', '#f2c436'], ['morado', '#8650b9'], ['violeta', '#8252dc'],
  ['celeste', '#88cced'], ['beige', '#e5d9c2'], ['dorado', '#c9a54f'], ['plateado', '#c7c9ce'],
]);
export function optionColorLabel(variant: { title: string; options?: Record<string, string>; color?: string | null }) {
  const declared = variantSwatchLabel(variant);
  if (declared || Object.keys(variant.options ?? {}).some(name => /^color$/i.test(name.trim()))) return declared;
  const label = (variant.color || variant.title).trim();
  return named.has(label.normalize('NFC').toLowerCase()) || optionSwatchTone(label) ? label : null;
}

export function ColorDot({ label }: { label: string }) {
  const tone = optionSwatchTone(label);
  const fill = tone ? fills[tone] : named.get(label.trim().normalize('NFC').toLowerCase());
  return fill ? <span aria-hidden="true" className="variant-color-dot" data-testid="color-swatch" style={{ backgroundColor: fill }} /> : null;
}
