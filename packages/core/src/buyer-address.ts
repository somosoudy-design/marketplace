import { VE_PHONE, type AddressInput } from './validation';

export function addressDraft(address?: AddressInput, first = false) {
  return {
    label: address?.label ?? 'Casa',
    recipient: address?.recipient ?? '',
    phone: address?.phone ?? '',
    region_code: address?.region_code ?? '',
    city: address?.city ?? '',
    line1: address?.line1 ?? '',
    municipality: address?.municipality ?? '',
    reference: address?.reference ?? '',
    id_document: address?.id_document ?? '',
    is_default: first || !!address?.is_default,
  };
}
export function deliveryPhone(input: string) {
  const text = input.trim();
  // A pasted contact can use parentheses or non-breaking spaces. Never guess digits.
  const digits = /^[+0-9().\s-]+$/.test(text) ? text.replace(/[().\s-]/g, '') : text;
  return !VE_PHONE.test(text) && VE_PHONE.test(digits) ? digits : text;
}

const normalized = (text: string) =>
  text
    .trim()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase();
export function cityOptions<T extends { name: string }>(cities: readonly T[], input: string, limit = 5) {
  const text = normalized(input);
  if (text && cities.some((c) => normalized(c.name) === text)) return [];
  const prefix = cities.filter((c) => normalized(c.name).startsWith(text));
  const matches = text
    ? cities.filter((c) => !normalized(c.name).startsWith(text) && normalized(c.name).includes(text))
    : [];
  return [...prefix, ...matches].slice(0, limit);
}
export function changeRegion<T extends { region_code: string; city: string; municipality: string }>(
  form: T,
  code: string,
): T {
  const clear = !!form.region_code && form.region_code !== code;
  return { ...form, region_code: code, city: clear ? '' : form.city, municipality: clear ? '' : form.municipality };
}
