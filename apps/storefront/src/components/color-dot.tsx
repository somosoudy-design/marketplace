import { optionSwatchTone, variantSwatchLabel } from '@kora/core';
import { optionSwatchFill } from '@kora/design-tokens';

export function optionColorLabel(variant: { title: string; options?: Record<string, string>; color?: string | null }) {
  const declared = variantSwatchLabel(variant);
  if (declared || Object.keys(variant.options ?? {}).some(name => /^color$/i.test(name.trim()))) return declared;
  const label = (variant.color || variant.title).trim();
  return optionSwatchFill(label, optionSwatchTone(label)) ? label : null;
}

export function ColorDot({ label }: { label: string }) {
  const fill = optionSwatchFill(label, optionSwatchTone(label));
  return fill ? <span aria-hidden="true" className="variant-color-dot" data-testid="color-swatch" style={{ backgroundColor: fill }} /> : null;
}
