import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';

interface AppUpdateToastProps {
  isUpdating?: boolean;
  onApplyUpdate: () => void;
  onDismiss: () => void;
}

export function AppUpdateToast({
  isUpdating = false,
  onApplyUpdate,
  onDismiss,
}: AppUpdateToastProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return createPortal(
    <aside
      role="status"
      aria-live="polite"
      aria-label="Nouvelle version de l’application disponible"
      className="no-print animate-fade-slide-up fixed inset-x-3 bottom-[4.75rem] z-[64] overflow-hidden rounded-2xl border border-indigo-200/90 bg-white/95 shadow-2xl backdrop-blur-md sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px] dark:border-indigo-800/70 dark:bg-slate-900/95"
    >
      <div
        className="h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500"
        aria-hidden="true"
      />

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
              {isUpdating ? (
                <RefreshCw className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-indigo-700 uppercase dark:bg-indigo-950/80 dark:text-indigo-300">
                <span
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500"
                  aria-hidden="true"
                />
                Nouvelle version
              </span>
              <h2 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-slate-50">
                {isUpdating ? 'Mise à jour en cours…' : 'Mise à jour prête'}
              </h2>
            </div>
          </div>

          {!isUpdating ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fermer et rappeler plus tard"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Une version plus récente de <strong>Fiches L3 MDO</strong> est prête. Tes notes,
          favoris et ta progression restent intégralement conservés.
        </p>

        <button
          type="button"
          onClick={() => setDetailsOpen((o) => !o)}
          aria-expanded={detailsOpen}
          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          <span>Que contient la mise à jour ?</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${detailsOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {detailsOpen ? (
          <ul className="mt-2 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
              <span>Dernières améliorations d’interface, fonctionnalités et correctifs.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
              <span>Actualisation du cache hors-ligne (rechargement rapide en moins d’1 s).</span>
            </li>
          </ul>
        ) : null}

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            disabled={isUpdating}
            onClick={onApplyUpdate}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-75"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isUpdating ? 'Mise à jour en cours…' : 'Mettre à jour maintenant'}
          </button>

          {!isUpdating ? (
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Plus tard
            </button>
          ) : null}
        </div>
      </div>
    </aside>,
    document.body,
  );
}
