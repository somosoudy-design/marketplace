/** A general strike-through price must never create a sale for every colour. */
export function optionPreviousPrice(
  product: { price_usd: number; compare_at_usd: number | null },
  choice:
    { price_usd: number; active: boolean; stock: number | null; compare_at_usd?: number | null } | null | undefined,
  optionCount: number,
) {
  if (!choice?.active || choice.stock === 0 || !Number.isFinite(choice.price_usd) || choice.price_usd <= 0) return null;
  const previous =
    'compare_at_usd' in choice
      ? choice.compare_at_usd
      : optionCount === 1 && choice.price_usd === product.price_usd
        ? product.compare_at_usd
        : null;
  return typeof previous === 'number' && Number.isFinite(previous) && previous > choice.price_usd ? previous : null;
}
