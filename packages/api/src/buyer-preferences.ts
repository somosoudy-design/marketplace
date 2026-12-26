import type { Profile } from './types';

export type PreferenceName = 'marketing' | 'personalized' | 'push';
type Patch = Partial<Pick<Profile, 'marketing_opt_in' | 'personalization_enabled' | 'preferences'>>;
type Account = {
  profile: (id: string) => Promise<Profile | null>;
  changePreference: (id: string, version: string, patch: Patch) => Promise<Profile | null>;
};
type Access = { api: { account: Account }; assertCurrent: () => Promise<void> };
export class PreferenceError extends Error {
  constructor(readonly reason: 'changed' | 'missing' | 'unconfirmed') {
    super(
      reason === 'changed'
        ? 'Tus preferencias cambiaron en otro lugar. Revisa la versión actual antes de continuar.'
        : reason === 'unconfirmed'
          ? 'No pudimos confirmar el cambio. Actualiza tus preferencias para comprobarlo.'
          : 'No pudimos leer tus preferencias. Actualiza para volver a intentarlo.',
    );
  }
}

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function isCurrentProfile(profile: Profile | null | undefined, id: string): profile is Profile {
  return (
    !!profile &&
    profile.id === id &&
    !!profile.updated_at &&
    Number.isFinite(Date.parse(profile.updated_at)) &&
    typeof profile.marketing_opt_in === 'boolean' &&
    typeof profile.personalization_enabled === 'boolean'
  );
}

/** The push preference is the account default, independent of the operating system permission. */
export function pushPreference(profile: Profile): boolean | undefined {
  if (!record(profile.preferences)) return;
  const notices = profile.preferences.notifications;
  if (notices == null) return true;
  if (!record(notices)) return;
  const value = notices.push;
  if (value == null) return true;
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return;
}

export function preferenceValue(profile: Profile, name: PreferenceName) {
  if (name === 'push') return pushPreference(profile);
  return name === 'marketing' ? profile.marketing_opt_in : profile.personalization_enabled;
}

function change(profile: Profile, name: PreferenceName, value: boolean): Patch {
  if (name === 'marketing') return { marketing_opt_in: value };
  if (name === 'personalized') return { personalization_enabled: value };
  const settings = profile.preferences;
  if (!record(settings) || pushPreference(profile) === undefined) throw new PreferenceError('missing');
  return {
    preferences: {
      ...settings,
      notifications: { ...(record(settings.notifications) ? settings.notifications : {}), push: value },
    },
  };
}

/**
 * Read the current profile before merging nested preferences. Guard the actual write
 * by both owner and updated_at. A lost reply permits one read, never a second write.
 */
export async function saveBuyerPreference(
  access: Access,
  id: string,
  previous: Profile,
  field: PreferenceName,
  value: boolean,
) {
  const { account } = access.api;
  if (!isCurrentProfile(previous, id) || typeof value !== 'boolean' || preferenceValue(previous, field) === undefined) {
    throw new PreferenceError('missing');
  }
  const current = await account.profile(id);
  await access.assertCurrent();
  if (!isCurrentProfile(current, id)) throw new PreferenceError('missing');
  const actual = preferenceValue(current, field);
  if (actual === value) return current;
  if (actual !== preferenceValue(previous, field) || previous.updated_at !== current.updated_at)
    throw new PreferenceError('changed');
  const patch = change(current, field, value);
  let saved: Profile | null;
  try {
    saved = await account.changePreference(id, current.updated_at, patch);
  } catch {
    await access.assertCurrent();
    const confirmed = await account.profile(id).catch(() => null);
    await access.assertCurrent();
    if (isCurrentProfile(confirmed, id) && preferenceValue(confirmed, field) === value) return confirmed;
    throw new PreferenceError('unconfirmed');
  }
  await access.assertCurrent();
  if (saved === null) throw new PreferenceError('changed');
  if (!isCurrentProfile(saved, id) || preferenceValue(saved, field) !== value) throw new PreferenceError('unconfirmed');
  return saved;
}
