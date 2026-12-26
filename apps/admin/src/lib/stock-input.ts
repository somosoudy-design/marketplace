/** An empty field must never change availability. Match the nonnegative Postgres integer column. */
export function stockInput(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const amount = Number(value);
  return Number.isInteger(amount) && amount <= 2_147_483_647 ? amount : null;
}
