'use client';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

type Toast = { id: number; tone: 'success' | 'danger'; text: string };
const Ctx = createContext<(tone: Toast['tone'], text: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((tone: Toast['tone'], text: string) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, tone, text }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), tone === 'danger' ? 7000 : 3500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-[max(12px,env(safe-area-inset-bottom))] right-3 z-50 flex w-[min(calc(100vw-24px),380px)] flex-col gap-2 sm:right-5">
        {items.map((t) => (
          <div key={t.id} role={t.tone === 'danger' ? 'alert' : 'status'} className={`pointer-events-auto flex items-center gap-2 rounded-[14px] border border-line py-1 pr-1 pl-3 shadow-lg ${t.tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-raised text-ink'}`}>
            {t.tone === 'danger' ? <CircleAlert size={18} className="mt-0.5 shrink-0" /> : <CircleCheck size={18} className="mt-0.5 shrink-0 text-success" />}
            <p className="min-w-0 flex-1 py-2 text-sm font-medium wrap-anywhere">{t.text}</p>
            <button type="button" className="grid size-11 shrink-0 place-items-center rounded-xl" aria-label="Cerrar aviso"
              onClick={() => setItems(items => items.filter(item => item.id !== t.id))}>
              <X aria-hidden size={18} />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const push = useContext(Ctx);
  return {
    ok: (text: string) => push('success', text),
    error: (e: unknown) => push('danger', e instanceof Error ? e.message : String(e)),
  };
}
