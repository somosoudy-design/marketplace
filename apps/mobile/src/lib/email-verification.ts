import { OTP_RESEND_SECONDS, OTP_VALID_MINUTES, authErrorKind, authErrorMessage } from '@kora/core';

export type CodeRequest = { sentAt: number; resendAt: number; notice?: string; error?: string };
type Pending = CodeRequest & { email: string; key: string; expiresAt: number; origin: 'login' | 'register' };
let next: Pending | undefined;

export function codeRequested(now = Date.now()): CodeRequest {
  return { sentAt: now, resendAt: now + OTP_RESEND_SECONDS * 1000 };
}

// Only a user-initiated sign-in can ask for a new code. Opening a screen never does.
export async function requestConfirmation(send: () => Promise<void>): Promise<CodeRequest> {
  try {
    await send();
    return { ...codeRequested(), notice: 'Tu correo aún no está confirmado. Te enviamos un código.' };
  } catch (error) {
    const reason = authErrorKind(error);
    if (reason.kind === 'resend_too_soon') {
      return { sentAt: 0, resendAt: Date.now() + (reason.seconds ?? OTP_RESEND_SECONDS) * 1000, notice: 'Ya te enviamos un código hace poco. Usa el último que recibiste.' };
    }
    return { sentAt: 0, resendAt: 0, error: authErrorMessage(error) };
  }
}

// One transient handoff, never the address or code in a URL, query cache or storage.
export function prepareVerification(key: string, email: string, origin: Pending['origin'], request: CodeRequest = codeRequested()) {
  next = { ...request, origin, email: email.trim(), key, expiresAt: Date.now() + OTP_VALID_MINUTES * 60_000 };
  return { verification: key };
}

export function pendingVerification(key: unknown) {
  if (next && next.key === key && next.expiresAt > Date.now()) return next;
  return undefined;
}

export function clearVerification(key: unknown) {
  if (next?.key === key) next = undefined;
}
