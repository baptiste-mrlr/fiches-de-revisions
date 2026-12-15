import { useEffect } from 'react';
import { CheckCircle2, Download, MoreVertical, Share, Smartphone, WifiOff, X } from 'lucide-react';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  isIos: boolean;
  canPromptInstall: boolean;
  onPromptNative: () => Promise<boolean>;
}

export function InstallAppModal({
  open,
  onClose,
  isIos,
  canPromptInstall,
  onPromptNative,
}: InstallAppModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="install-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-50">
                Installer l’application mobile
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Icône sur l’écran d’accueil + accès hors-ligne
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-sm">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Consultable sans réseau</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Plein écran sans barre web</span>
            </div>
          </div>

          {canPromptInstall ? (
            <button
              type="button"
              onClick={async () => {
                const ok = await onPromptNative();
                if (ok) onClose();
              }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Installer maintenant en 1 clic
            </button>
          ) : null}

          <div className={`space-y-2 rounded-xl border p-3.5 ${isIos ? 'border-indigo-300 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/30' : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50'}`}>
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <Share className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              Sur iPhone / iPad (Safari)
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <li>
                Ouvre ce lien dans <strong>Safari</strong>, puis appuie sur le bouton <strong>Partager</strong> (carré avec flèche vers le haut).
              </li>
              <li>
                Fais défiler et appuie sur <strong>« Sur l’écran d’accueil »</strong>.
              </li>
              <li>
                Valide sur <strong>Ajouter</strong> : l’icône <em>ReviseL3 MDO</em> apparaît sur ton téléphone.
              </li>
            </ol>
          </div>

          <div className={`space-y-2 rounded-xl border p-3.5 ${!isIos && !canPromptInstall ? 'border-indigo-300 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/30' : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50'}`}>
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <MoreVertical className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              Sur Android (Chrome / Edge / Samsung)
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <li>
                Appuie sur le menu <strong>⋮</strong> en haut à droite de ton navigateur.
              </li>
              <li>
                Appuie sur <strong>« Installer l’application »</strong> (ou <em>« Ajouter à l’écran d’accueil »</em>).
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
