'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Dialog } from './ui';

type Transition = () => void;
type DraftContext = {
  register: () => () => void;
  leave: (action: Transition) => void;
};
const Drafts = createContext<DraftContext | null>(null);

/** Keep drafts in their own form. This boundary only holds anonymous registrations. */
export function DraftBoundary({ children }: { children: ReactNode }) {
  const drafts = useRef(new Set<symbol>());
  const [request, setRequest] = useState<Transition | null>(null);
  const accepted = useRef(false);
  const register = useCallback(() => {
    const token = Symbol();
    drafts.current.add(token);
    const before = (event: BeforeUnloadEvent) => {
      if (accepted.current) return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', before);
    return () => {
      window.removeEventListener('beforeunload', before);
      drafts.current.delete(token);
    };
  }, []);
  const leave = useCallback((action: Transition) => {
    if (!drafts.current.size || accepted.current) action();
    else setRequest(() => action);
  }, []);
  const value = useMemo(() => ({ register, leave }), [register, leave]);
  useEffect(() => {
    const checkLink = (event: MouseEvent) => {
      if (
        accepted.current ||
        !drafts.current.size ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const a = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin)
        return;
      if (a.pathname === location.pathname && a.search === location.search && a.hash) return;
      event.preventDefault();
      event.stopPropagation();
      leave(() => {
        if (a.isConnected) a.click();
      });
    };
    document.addEventListener('click', checkLink, true);
    return () => document.removeEventListener('click', checkLink, true);
  }, [leave]);
  const stay = () => setRequest(null);
  return (
    <Drafts.Provider value={value}>
      {children}
      <Dialog
        open={!!request}
        title="¿Salir sin guardar?"
        onClose={stay}
        footer={
          <>
            <Button variant="secondary" onClick={stay}>
              Seguir editando
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const go = request;
                stay();
                accepted.current = true;
                try {
                  go?.();
                } finally {
                  accepted.current = false;
                }
              }}
            >
              Salir sin guardar
            </Button>
          </>
        }
      >
        <p>Si sales, perderás los cambios que aún no has guardado.</p>
      </Dialog>
    </Drafts.Provider>
  );
}

export function useUnsavedDraft(changed: boolean) {
  const boundary = useContext(Drafts);
  useEffect(() => {
    if (changed) return boundary?.register();
  }, [boundary, changed]);
}

export function useLeaveForm() {
  const boundary = useContext(Drafts);
  return (action: Transition) => {
    if (boundary) boundary.leave(action);
    else action();
  };
}
