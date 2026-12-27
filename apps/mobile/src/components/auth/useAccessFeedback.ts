import { useState } from 'react';
import { isConnected, useOnline } from '@/lib/query';

/** Save the label of the interrupted action. Never keep a request or credentials for reconnection. */
export function useAccessFeedback(initial: string | null = null) {
  const [problem, setProblem] = useState(initial);
  const [action, setAction] = useState('');
  const online = useOnline();

  function setError(message: string | null) {
    setAction('');
    setProblem(message);
  }

  function canSend(label: string) {
    if (isConnected()) {
      setError(null);
      return true;
    }
    setProblem(null);
    setAction(label);
    return false;
  }

  const error = !action
    ? problem
    : online
      ? `Ya tienes conexión. Pulsa «${action}».`
      : `Cuando vuelva internet, pulsa «${action}».`;
  const tone = !action ? 'danger' : online ? 'brand' : 'warning';
  return { error, setError, canSend, tone } as const;
}
