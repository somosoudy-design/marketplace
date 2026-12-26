'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { captureBuyerApi } from '@/lib/actor-api';

export function usePublicationRules(buyer: string) {
  const [agreed, setAgreed] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ['participation', buyer],
    staleTime: 0,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const bound = await captureBuyerApi(buyer);
      const value = await bound.api.ugc.status();
      await bound.assertCurrent();
      return value;
    },
  });
  const accepted = !!q.data && (q.data.accepted || agreed === q.data.version);
  return { q, agreed, setAgreed, ready: accepted && q.isSuccess && !q.isFetching && q.fetchStatus !== 'paused' };
}
export function PublicationRules({
  rules,
  locked,
}: {
  rules: ReturnType<typeof usePublicationRules>;
  locked: boolean;
}) {
  const { q, agreed, setAgreed } = rules;
  const value = q.data;
  if (q.fetchStatus === 'paused') return <p role="status">Reconéctate para consultar las normas.</p>;
  if (q.isError)
    return (
      <div role="alert">
        No pudimos consultar las normas.{' '}
        <button type="button" className="text-button" onClick={() => q.refetch()}>
          Reintentar
        </button>
      </div>
    );
  if (!value) return <p role="status">Consultando las normas…</p>;
  return (
    <div className="opinion-policy">
      <details open={!value.accepted}>
        <summary>
          {value.policy.title}
          {value.accepted ? ' · Aceptadas' : ''}
          <ChevronDown size={16} aria-hidden />
        </summary>
        {value.policy.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </details>
      {!value.accepted ? (
        <label>
          <input
            type="checkbox"
            disabled={locked}
            checked={agreed === value.version}
            onChange={(e) => setAgreed(e.target.checked ? value.version : null)}
          />
          He leído y acepto las normas para compartir mi opinión.
        </label>
      ) : null}
    </div>
  );
}
