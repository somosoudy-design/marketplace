import { decimalInput } from './decimal-input';

const fields = ['available_usd', 'scheduled_usd', 'pending_usd', 'paid_out_usd', 'commissions_usd'] as const;
type Key = (typeof fields)[number];
export type Balance = Record<Key, number> & { free_usd: number };
export const USD_LIMIT = 999_999_999_999.99;
export const cents = (value: number) => Math.round(value * 100);
export function readBalance(input: unknown): Balance {
  const obj = input as Partial<Record<Key, unknown>> | null;
  const b = {} as Balance;
  for (const key of fields) {
    const value = obj?.[key];
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      !Number.isSafeInteger(cents(value)) ||
      cents(value) / 100 !== value ||
      (key === 'scheduled_usd' && value < 0)
    )
      throw new Error('Faltan datos para calcular el saldo de la tienda.');
    b[key] = value;
  }
  b.free_usd = Math.max(0, cents(b.available_usd) - cents(b.scheduled_usd)) / 100;
  return b;
}
// A negative store balance never reduces what another store can schedule.
export function totalBalances(values: Balance[]): Balance | null {
  if (!values.length) return null;
  const total = {} as Balance;
  for (const key of [...fields, 'free_usd'] as const) {
    const count = values.reduce((n, b) => n + cents(b[key]), 0);
    if (!Number.isSafeInteger(count)) return null;
    total[key] = count / 100;
  }
  return total;
}
export function sameBalance(a: Balance, b: Balance) {
  return a.available_usd === b.available_usd && a.scheduled_usd === b.scheduled_usd;
}
export type PayoutAction = 'schedule' | 'credit' | 'debit';
type AmountCheck = { amount: number; error: null } | { amount: null; error: string };
export function payoutAmount(input: string, mode: PayoutAction, balance: Balance): AmountCheck {
  const value = decimalInput(input);
  if (value === null || value <= 0)
    return { amount: null, error: 'Usa un monto positivo, sin signo y con hasta dos decimales.' };
  if (value > USD_LIMIT) return { amount: null, error: 'El monto supera el límite por operación.' };
  if (mode === 'schedule' && value > balance.free_usd)
    return { amount: null, error: 'El monto supera lo que queda por programar.' };
  return { amount: mode === 'debit' ? -value : value, error: null };
}
