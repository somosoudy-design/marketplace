'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useAuth } from './auth';
import { koraForActor } from './kora';
import { ugcOwner } from './ugc-owner';

export type BoundPanel = Awaited<ReturnType<typeof koraForActor>>;

type Options = {
  enabled: boolean;
  verify: (bound: BoundPanel) => Promise<boolean>;
  submit: (bound: BoundPanel) => Promise<unknown>;
  invalidate: readonly string[];
  complete: () => void;
  staleMessage?: string;
};

// One action per open dialog. Read the target again with the same credentials,
// never resume an offline write or replay a request after a lost response.
export function usePanelDecision({ enabled, verify, submit, invalidate, complete, staleMessage }: Options) {
  const { userId } = useAuth();
  const [initial] = useState(() => ({ userId, owner: ugcOwner.snapshot() }));
  const [issue, setIssue] = useState<string | null>(null);
  const gate = useRef(false);
  const queryClient = useQueryClient();
  const sameSession = () => initial.userId === userId && initial.owner === ugcOwner.snapshot();
  const refresh = () => {
    for (const key of invalidate) void queryClient.invalidateQueries({ queryKey: [key] });
  };
  const mutation = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async () => {
      if (!enabled || !userId || !sameSession() || issue) return 'stale';
      const bound = await koraForActor(userId);
      if (!(await verify(bound))) return 'stale';
      await bound.assertCurrent();
      if (!sameSession()) return 'stale';
      try {
        await submit(bound);
        await bound.assertCurrent();
        return 'ok';
      } catch {
        return 'unknown';
      }
    },
    onSuccess: (outcome) => {
      if (!sameSession()) return;
      refresh();
      if (outcome === 'ok') {
        complete();
        return;
      }
      setIssue(
        outcome === 'stale'
          ? (staleMessage ?? 'Los datos cambiaron. No se envió la operación. Vuelve a la lista y revísala.')
          : 'No pudimos comprobar el resultado. Consulta los datos actualizados antes de repetir la operación.',
      );
    },
    onError: () => {
      if (!sameSession()) return;
      refresh();
      setIssue('No pudimos comprobar los datos actuales. No se envió la operación. Vuelve a cargar la lista.');
    },
  });
  function confirm() {
    if (!enabled || issue || gate.current || mutation.isPending) return;
    gate.current = true;
    mutation.mutate();
  }
  return { confirm, issue, pending: mutation.isPending };
}
