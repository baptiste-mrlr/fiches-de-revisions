import { useEffect, useRef, useState } from 'react';
import { Award, Sparkles, X } from 'lucide-react';

export interface CelebrationPayload {
  title: string;
  subtitle?: string;
}

const CELEBRATION_EVENT = 'revisel3:celebrate';

export function triggerCelebration(payload: CelebrationPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CelebrationPayload>(CELEBRATION_EVENT, { detail: payload }));
}

export function CelebrationToast() {
  const [item, setItem] = useState<CelebrationPayload | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const onCelebrate = (e: Event) => {
      const detail = (e as CustomEvent<CelebrationPayload>).detail;
      if (!detail) return;
      setItem(detail);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setItem(null);
      }, 3800);
    };
    window.addEventListener(CELEBRATION_EVENT, onCelebrate);
    return () => {
      window.removeEventListener(CELEBRATION_EVENT, onCelebrate);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!item) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print animate-confetti-pop fixed top-16 right-3.5 z-[80] w-[calc(100vw-1.75rem)] max-w-sm rounded-2xl border border-emerald-200 bg-white/95 p-3.5 shadow-2xl backdrop-blur-md sm:top-18 sm:right-6 dark:border-emerald-800/70 dark:bg-slate-900/95"
    >
      <div className="flex items-start gap-3">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
          <Award className="h-5 w-5" aria-hidden="true" />
          <Sparkles className="absolute -top-1.5 -right-1.5 h-4 w-4 text-amber-400" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-50">{item.title}</p>
          {item.subtitle ? (
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{item.subtitle}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setItem(null)}
          aria-label="Fermer"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
