'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui';

/** Provide an escape even if the last item on a later page just disappeared. */
export function Pagination({
  page,
  more,
  change,
  label,
  busy,
}: {
  page: number;
  more: boolean;
  change: (n: number) => void;
  label: string;
  busy?: boolean;
}) {
  if (!page && !more) return null;
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-center gap-2 pb-1" aria-label={'Páginas de ' + label}>
      {page > 0 && (
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => change(page - 1)}>
          <ChevronLeft size={15} aria-hidden />
          Anterior
        </Button>
      )}
      <span role="status" className="px-1 text-sm">
        Página {page + 1}
      </span>
      {more && (
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => change(page + 1)}>
          Siguiente
          <ChevronRight size={15} aria-hidden />
        </Button>
      )}
    </nav>
  );
}
