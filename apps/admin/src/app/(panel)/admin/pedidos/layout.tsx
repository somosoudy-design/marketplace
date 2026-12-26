'use client';
import type { ReactNode } from 'react';
import { OrderFilters } from '@/lib/order-filters';
import { useAuth } from '@/lib/auth';

export default function OrdersLayout({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  return <OrderFilters key={userId}>{children}</OrderFilters>;
}
