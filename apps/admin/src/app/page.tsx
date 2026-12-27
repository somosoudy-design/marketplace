'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AccessProblem } from '@/components/AccessProblem';
import { Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { panelHome } from '@/lib/panel-navigation';

export default function Home() {
  const { ready, session, isAdmin, isSeller, accessError } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!ready || accessError) return;
    if (!session) router.replace('/login');
    else router.replace(panelHome(isAdmin, isSeller));
  }, [ready, session, isAdmin, isSeller, accessError, router]);
  if (accessError) return <AccessProblem />;
  return <Loading rows={3} />;
}
