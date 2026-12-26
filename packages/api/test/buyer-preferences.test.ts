import { describe, expect, it, vi } from 'vitest';
import type { Profile } from '../src/types';
import { pushPreference, saveBuyerPreference } from '../src/buyer-preferences';

const previous = {
  id: 'buyer',
  full_name: 'Cliente',
  updated_at: '2026-12-21T22:03:12.345Z',
  marketing_opt_in: false,
  personalization_enabled: true,
  preferences: { region: 've', notifications: { push: true, order: false } },
} as unknown as Profile;
function setup() {
  const profile = vi.fn(async (): Promise<Profile | null> => previous);
  const changePreference = vi.fn(
    async (_id: string, _stamp: string, patch: Partial<Profile>): Promise<Profile | null> => ({
      ...previous,
      ...patch,
    }),
  );
  const assertCurrent = vi.fn(async () => {});
  return {
    access: { api: { account: { profile, changePreference } }, assertCurrent },
    profile,
    changePreference,
    assertCurrent,
  };
}
describe('account preferences', () => {
  it('preserves unrelated settings and notification choices without changing the original', async () => {
    const { access, changePreference } = setup();
    const saved = await saveBuyerPreference(access, 'buyer', previous, 'push', false);
    expect(changePreference).toHaveBeenCalledWith('buyer', previous.updated_at, {
      preferences: { region: 've', notifications: { push: false, order: false } },
    });
    expect(pushPreference(saved)).toBe(false);
    expect(pushPreference(previous)).toBe(true);
  });
  it('does not overwrite another account, a newer version or an incomplete payload', async () => {
    for (const next of [
      null,
      { ...previous, id: 'seller' },
      { ...previous, updated_at: '2026-12-23T10:08:09.123Z' },
      { ...previous, marketing_opt_in: undefined },
    ]) {
      const { access, profile, changePreference } = setup();
      profile.mockResolvedValueOnce(next as Profile | null);
      await expect(saveBuyerPreference(access, 'buyer', previous, 'marketing', true)).rejects.toThrow();
      expect(changePreference).not.toHaveBeenCalled();
    }
  });
  it('blocks unsupported nested values and respects the default for an empty preference object', async () => {
    expect(pushPreference({ ...previous, preferences: {} })).toBe(true);
    expect(pushPreference({ ...previous, preferences: { notifications: { push: 'false' } } })).toBe(false);
    for (const data of [null, 'unknown', [], { notifications: [] }, { notifications: { push: 123 } }]) {
      const { access, changePreference } = setup();
      await expect(
        saveBuyerPreference(access, 'buyer', { ...previous, preferences: data as Profile['preferences'] }, 'push', false),
      ).rejects.toMatchObject({ reason: 'missing' });
      expect(changePreference).not.toHaveBeenCalled();
    }
  });
  it('does not write again if already applied', async () => {
    const { access, profile, changePreference } = setup();
    profile.mockResolvedValueOnce({ ...previous, marketing_opt_in: true });
    expect((await saveBuyerPreference(access, 'buyer', previous, 'marketing', true)).marketing_opt_in).toBe(true);
    expect(changePreference).not.toHaveBeenCalled();
  });
  it('accepts a lost response only after a matching read and never resubmits', async () => {
    for (const applied of [true, false]) {
      const { access, profile, changePreference } = setup();
      profile.mockResolvedValueOnce(previous).mockResolvedValueOnce({ ...previous, marketing_opt_in: applied });
      changePreference.mockRejectedValueOnce(new Error('lost'));
      const result = saveBuyerPreference(access, 'buyer', previous, 'marketing', true);
      if (applied) await expect(result).resolves.toHaveProperty('marketing_opt_in', true);
      else await expect(result).rejects.toMatchObject({ reason: 'unconfirmed' });
      expect(changePreference).toHaveBeenCalledTimes(1);
      expect(profile).toHaveBeenCalledTimes(2);
    }
  });
  it('rules out an outdated version and refuses an unexpected returned account', async () => {
    for (const next of [null, previous, { ...previous, id: 'seller', personalization_enabled: false }]) {
      const { access, changePreference } = setup();
      changePreference.mockResolvedValueOnce(next);
      await expect(saveBuyerPreference(access, 'buyer', previous, 'personalized', false)).rejects.toThrow();
      expect(changePreference).toHaveBeenCalledWith('buyer', previous.updated_at, { personalization_enabled: false });
    }
  });
  it('aborts if the actor changes between the read and write', async () => {
    const { access, assertCurrent, changePreference } = setup();
    assertCurrent.mockRejectedValueOnce(new Error('account-changed'));
    await expect(saveBuyerPreference(access, 'buyer', previous, 'marketing', true)).rejects.toThrow('account-changed');
    expect(changePreference).not.toHaveBeenCalled();
  });
});
