import { useEffect } from 'react';
import { Keyboard, Layers, Search, X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SECTIONS = [
  {
    title: 'Navigation globale',
    Icon: Search,
    items: [
      { keys: ['Ctrl', 'K'], label: 'Ouvrir la recherche globale instantanée' },
      { keys: ['?'], label: 'Afficher ce guide des raccourcis clavier' },
      { keys: ['Échap'], label: 'Fermer une fenêtre, un menu ou quitter le mode Zen' },
    ],
  },
  {
    title: 'Flashcards',
    Icon: Layers,
    items: [
      { keys: ['Espace'], label: 'Retourner la carte (recto / verso)' },
      { keys: ['1', '2'], label: 'Marquer : 1 = À revoir · 2 = Je maîtrise' },
      { keys: ['←', '→'], label: 'Naviguer entre carte précédente et suivante' },
      { keys: ['Glisser ↔'], label: 'Sur mobile : droite = Je maîtrise, gauche = À revoir' },
    ],
  },
  {
    title: 'QCM (mode 1 par 1)',
    Icon: Keyboard,
    items: [
      { keys: ['A / B / C / D'], label: 'Sélectionner une réponse (ou touches 1 à 4)' },
      { keys: ['Entrée', '→'], label: 'Passer à la question suivante après correction' },
      { keys: ['←'], label: 'Revenir à la question précédente' },
    ],
  },
] as const;

export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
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
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-slide-up max-h-[90dvh] w-full max-w-lg overflow-x-hidden overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 id="shortcuts-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-50">
              Raccourcis clavier &amp; gestes
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {SECTIONS.map(({ title, Icon, items }) => (
            <section key={title} className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                <Icon className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                {title}
              </h3>
              <ul className="space-y-2">
                {items.map((item) => (
                  <li
                    key={item.label}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <span className="text-slate-700 dark:text-slate-200">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
