// Marketplace issues eight digits. Six-digit codes from earlier configurations can be submitted explicitly.
export const EMAIL_CODE_LENGTH = 8;
export const validEmailCode = (value: string) => /^\d{6,8}$/.test(value);

export function nextEmailCode(input: string, previous: string) {
  // A second paste may be appended to a full rejected code by the OS.
  // Do not turn phone numbers, dates plus a code, or two codes into a valid-looking prefix.
  const text = input.trim();
  const suffix = previous.length === EMAIL_CODE_LENGTH && text.startsWith(previous)
    ? text.slice(previous.length).trim() : '';
  const candidate = suffix && validEmailCode(suffix.replace(/[\s\u2010-\u2014-]/g, '')) ? suffix : text;
  const unlabelled = candidate.replace(/^(?:tu\s+)?c[oó]digo(?:\s+de\s+verificaci[oó]n)?(?:\s+es)?\s*:?\s*/i, '');
  const digits = unlabelled.replace(/[\s\u2010-\u2014-]/g, '');
  return /^\d{0,8}$/.test(digits) ? digits : '';
}
