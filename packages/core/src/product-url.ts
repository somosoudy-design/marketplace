// Encode the complete ID, so links can resolve independently of variant order or stock.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// UUIDs are public catalog identifiers. This codec works in Hermes and Node without Buffer or a DOM.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function encodeProductId(id: string) {
  if (!uuid.test(id)) return null;
  const hex = id.replaceAll('-', '');
  let out = '',
    value = 0,
    bits = 0;
  for (const digit of hex) {
    value = (value << 4) | Number.parseInt(digit, 16);
    bits += 4;
    if (bits >= 6) {
      bits -= 6;
      out += alphabet[(value >>> bits) & 63];
    }
  }
  if (bits) out += alphabet[(value << (6 - bits)) & 63];
  return out;
}

export function decodeProductId(code: string) {
  // The final four bits are padding. Reject aliases with nonzero padding bits.
  if (!/^[A-Za-z0-9_-]{21}[AQgw]$/.test(code)) return '';
  let hex = '',
    value = 0,
    bits = 0;
  for (const char of code) {
    value = (value << 6) | alphabet.indexOf(char);
    bits += 6;
    while (bits >= 4 && hex.length < 32) {
      bits -= 4;
      hex += ((value >>> bits) & 15).toString(16);
    }
  }
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

type QueryValue = string | readonly string[] | undefined;
const values = (value: QueryValue): readonly string[] => (typeof value === 'string' ? [value] : (value ?? []));

export function requestedProductVariant(legacy: QueryValue, compact: QueryValue) {
  const previous = values(legacy);
  if (previous.length) return previous.length === 1 ? previous[0] : undefined;
  const current = values(compact);
  if (!current.length) return undefined;
  // An invalid compact link is an unavailable selection, never an automatic switch to another option.
  return current.length === 1 ? decodeProductId(current[0]!) : '';
}

export function productSharePath(slug: string, variantId?: string, productId?: string) {
  const id = productId && encodeProductId(productId);
  const path = id ? '/p/i/' + id : '/p/' + encodeURIComponent(slug);
  if (!variantId) return path;
  const code = encodeProductId(variantId);
  return path + (code ? '?v=' + code : '?variant=' + encodeURIComponent(variantId));
}

/** Mixed or repeated parameters cannot identify one option. Keep that distinct from no preference. */
export function variantFromShare(legacy: QueryValue, compact: QueryValue) {
  if (Array.isArray(legacy) || Array.isArray(compact) || (legacy != null && compact != null)) return '';
  const id = requestedProductVariant(legacy, compact);
  return id == null ? undefined : uuid.test(id) ? id.toLowerCase() : '';
}
export function shareVariant(id: unknown) {
  return typeof id === 'string' && uuid.test(id) ? id.toLowerCase() : undefined;
}
