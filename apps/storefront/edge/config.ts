export type PublicConfig = { NEXT_PUBLIC_SUPABASE_URL?: string; NEXT_PUBLIC_SUPABASE_ANON_KEY?: string };

// This path only reads the anonymous storefront from this project's public
// Supabase endpoints. Never copy client cookies, headers or query strings.
export function anonymousConfig(config: PublicConfig) {
  const key = config.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key || !/^https:\/\/mimnotafmfasvwrclxan\.supabase\.co\/?$/.test(config.NEXT_PUBLIC_SUPABASE_URL ?? '')) return null;
  const base = config.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, '') + '/rest/v1/';
  if (key.startsWith('sb_publishable_')) return { base, key, bearer: false };
  try {
    const payload = key.split('.')[1]!.replaceAll('-', '+').replaceAll('_', '/');
    const claims = JSON.parse(atob(payload));
    if (claims.role === 'anon' && claims.ref === 'mimnotafmfasvwrclxan') return { base, key, bearer: true };
  } catch { /* Unrecognized configuration must use the normal Next handler. */ }
  return null;
}
