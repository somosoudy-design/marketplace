import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '@/lib/supabase';

export function usePublicCollection(slug: string) {
  const info = useQuery({
    queryKey: ['public-collection', slug],
    enabled: !!slug,
    queryFn: () => api.catalog.collection(slug),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
  });
  const { refetch } = info;
  const end = info.data?.ends_at;
  useEffect(() => {
    if (!end) return;
    const timer = setTimeout(() => void refetch(), Math.min(2147483647, Math.max(0, Date.parse(end) - Date.now() + 1)));
    return () => clearTimeout(timer);
  }, [end, refetch, info.dataUpdatedAt]);
  const block = info.isFetchedAfterMount && !info.isError && info.fetchStatus !== 'paused' ? info.data : null;
  return { info, refetch, block };
}
