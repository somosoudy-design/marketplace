import { beforeEach, describe, expect, it, vi } from 'vitest';

const ports = vi.hoisted(() => ({
  dismissTo: vi.fn(), back: vi.fn(), replace: vi.fn(), canGoBack: vi.fn(), params: vi.fn(),
}));
vi.mock('expo-router', () => ({
  router: { dismissTo: ports.dismissTo, back: ports.back, replace: ports.replace, canGoBack: ports.canGoBack },
  useLocalSearchParams: ports.params,
}));
import { codeRequested, pendingVerification, clearVerification, prepareVerification, requestConfirmation } from '../../apps/mobile/src/lib/email-verification';
import { authTarget, finishAuth, safeAuthReturn, useAuthReturn } from '../../apps/mobile/src/lib/auth-navigation';

describe('payment preference through existing mobile account and legal screens', () => {
  beforeEach(() => { vi.clearAllMocks(); ports.canGoBack.mockReturnValue(false); });

  it('preserves the sanitized preference across sign-in, sign-up and email verification', () => {
    const returnTo = '/checkout?plan=three_parts';
    for (const pathname of ['/sign-in', '/sign-up', '/verify-email'] as const) {
      const target = authTarget(pathname, returnTo, { verification: 'pending', email: 'buyer@example.com' } as { verification: string });
      expect(target).toEqual({ pathname, params: { ...(pathname === '/verify-email' ? { verification: 'pending' } : {}), returnTo } });
      ports.params.mockReturnValue(target.params);
      expect(useAuthReturn()).toBe(returnTo);
    }
    expect(ports.dismissTo).not.toHaveBeenCalled();
  });

  it('never forwards duplicated or invalid plans, tokens or outside destinations', () => {
    for (const value of ['/checkout?plan=full&plan=three_parts', '/checkout?plan=%2Fexternal', '/checkout?access_token=discard']) {
      expect(safeAuthReturn(value)).toBe('/checkout');
    }
    for (const value of ['//outside.invalid/checkout', '/checkout#token', ['/checkout?plan=three_parts']]) {
      expect(safeAuthReturn(value)).toBeUndefined();
    }
    expect(safeAuthReturn('/product/p1?variant=v1&plan=three_parts&other=discard')).toBe('/product/p1?variant=v1&plan=three_parts');
  });

  it('finishes only at the internal destination and retains the existing back/home fallback', () => {
    finishAuth('/checkout?plan=three_parts');
    expect(ports.dismissTo).toHaveBeenCalledWith('/checkout?plan=three_parts');
    expect(ports.back).not.toHaveBeenCalled(); expect(ports.replace).not.toHaveBeenCalled();
    ports.canGoBack.mockReturnValue(true); finishAuth('//outside.invalid');
    expect(ports.back).toHaveBeenCalledOnce();
    ports.canGoBack.mockReturnValue(false); finishAuth();
    expect(ports.replace).toHaveBeenCalledWith('/');
  });
});

describe('private verification and shared product destinations', () => {
  it('keeps the variant on a compact link and removes conflicting choices', () => {
    const path = '/p/i/oKAAAAAAQACAAAAAAAAAAQ';
    const selected = path + '?v=oKAAAAAAQACAAAAAAAABEQ';
    expect(safeAuthReturn(selected + '&token=discard')).toBe(selected);
    expect(safeAuthReturn(selected + '&variant=v1')).toBe(path);
    expect(safeAuthReturn(selected + '&v=another')).toBe(path);
    expect(safeAuthReturn('/p/i/x')).toBeUndefined();
    expect(safeAuthReturn('/p/i/1234567890123456789012')).toBeUndefined();
    expect(safeAuthReturn('/product/p1?variant=v1&variant=v2')).toBe('/product/p1');
    expect(safeAuthReturn('/checkout?variant=v1')).toBe('/checkout');
  });

  it('only delivers the address to its local step, supersedes and clears the selection', () => {
    const first = prepareVerification(crypto.randomUUID(), 'first@example.com', 'register');
    const current = prepareVerification(crypto.randomUUID(), ' buyer@example.com ', 'login');
    const route = authTarget('/verify-email', '/cart', current);
    expect(JSON.stringify(route)).not.toMatch(/example|resend|email[":=]+buyer/i);
    expect(pendingVerification(first.verification)).toBeUndefined();
    expect(pendingVerification([current.verification])).toBeUndefined();
    clearVerification(first.verification);
    expect(pendingVerification(current.verification)?.email).toBe('buyer@example.com');
    clearVerification(current.verification);
    expect(pendingVerification(current.verification)).toBeUndefined();
  });

  it('expires the transfer and respects the resend window', async () => {
    vi.useFakeTimers();
    try {
      const { verification } = prepareVerification(crypto.randomUUID(), 'buyer@example.com', 'register');
      expect(pendingVerification(verification)?.resendAt).toBe(codeRequested().sentAt+60_000);
      vi.advanceTimersByTime(61*60_000);
      expect(pendingVerification(verification)).toBeUndefined();
      const send = vi.fn().mockRejectedValueOnce(new Error('For security purposes, you can only request this after 39 seconds.')).mockResolvedValueOnce(undefined);
      expect(await requestConfirmation(send)).toMatchObject({ sentAt: 0, resendAt: Date.now()+39_000 });
      expect(await requestConfirmation(send)).toMatchObject({ sentAt: Date.now(), resendAt: Date.now()+60_000 });
      expect(send).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });
});
