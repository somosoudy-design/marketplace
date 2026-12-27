'use client';
import { useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useLeaveForm } from './DraftBoundary';
import { Button } from './ui';

/** Preserve the draft guard. Only the auth event can confirm that the session ended. */
export function PanelExit({ compact = false }: { compact?: boolean }) {
  const { signOut } = useAuth();
  const leave = useLeaveForm();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function exit() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      await signOut();
    } catch {
      setError('No pudimos cerrar la sesión. Revisa tu conexión y vuelve a intentarlo.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return (
    <div>
      <Button
        type="button" variant={compact ? 'ghost' : 'secondary'}
        className={compact ? 'mt-1 -ml-2 text-[13px]' : 'w-full'}
        loading={busy} icon={LogOut} onClick={() => leave(() => void exit())}>
        {busy ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </Button>
      {error && <p className="mt-2 text-sm leading-relaxed text-danger" role="alert">{error}</p>}
    </div>
  );
}
