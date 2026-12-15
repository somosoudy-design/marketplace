import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// Keep private destinations identifiable in the tab switcher without putting
// buyer information, order numbers or query parameters in their titles.
export function privateScreen(title: string): Metadata {
  return { title, robots: { index: false, follow: false } };
}

export function PrivateLayout({ children }: { children: ReactNode }) {
  return children;
}
