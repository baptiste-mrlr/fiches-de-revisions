import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { BookMarked, ExternalLink, Search, X } from 'lucide-react';
import type { ContentIndex } from '../types';
import { extractGlossaryEntries, type GlossaryEntryType } from '../lib/glossaryExtractor';
import { getMatiereColors } from '../lib/palette';
import { RichMarkdown } from './RichMarkdown';

interface QuickGlossaryDrawerProps {
  open: boolean;
  onClose: () => void;
  index: ContentIndex;
  currentMatiereSlug: string;
}

const TYPE_META: Record<GlossaryEntryType, { label: string; badgeCls: string }> = {
  definition: {
    label: 'Définition',
    badgeCls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  auteur: {
    label: 'Auteur',
    badgeCls: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  formule: {
    label: 'Formule',
    badgeCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
};

export function QuickGlossaryDrawer({
  open,
  onClose,
  index,
  currentMatiereSlug,
}: QuickGlossaryDrawerProps) {
  const [scope, setScope] = useState<'matiere' | 'all'>('matiere');
  const [typeFilter, setTypeFilter] = useState<'all' | GlossaryEntryType>('all');
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const allEntries = useMemo(
    () => extractGlossaryEntries(index.fiches, index.matieres),
    [index.fiches, index.matieres],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (scope === 'matiere' && entry.matiereSlug !== currentMatiereSlug) return false;
      if (typeFilter !== 'all' && entry.type !== typeFilter) return false;
      if (q && !entry.searchText.includes(q)) return false;
      return true;
    });
  }, [allEntries, scope, currentMatiereSlug, typeFilter, query]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[75] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Glossaire rapide"
    >
      <div
        className="fixed inset-0 z-[70] bg-slate-950/40 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
      />
      <aside className="animate-fade-slide-up relative z-[75] flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              <BookMarked className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                Glossaire rapide
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {filtered.length} notion{filtered.length > 1 ? 's' : ''} trouvée{filtered.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              to="/glossaire"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
            >
              Plein écran
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le glossaire rapide"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chercher une définition, un auteur, une formule…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-semibold dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setScope('matiere')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  scope === 'matiere'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Cette matière
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  scope === 'all'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Tout le L3
              </button>
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'definition', label: 'Déf.' },
                  { id: 'auteur', label: 'Auteurs' },
                  { id: 'formule', label: 'Formules' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    typeFilter === t.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-700">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Aucune notion correspondante.
              </p>
              {scope === 'matiere' ? (
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className="mt-2 text-xs font-semibold text-indigo-600 underline dark:text-indigo-400"
                >
                  Élargir à tout le L3 MDO
                </button>
              ) : null}
            </div>
          ) : (
            filtered.slice(0, 60).map((entry) => {
              const meta = TYPE_META[entry.type];
              const mColors = getMatiereColors(entry.matiereCouleur);
              return (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${meta.badgeCls}`}>
                      {meta.label}
                    </span>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${mColors.badge}`}>
                      {entry.matiereNom}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                    {entry.title}
                  </h3>
                  <div className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    <RichMarkdown markdown={entry.content} />
                  </div>
                  <Link
                    to={`/matiere/${entry.matiereSlug}/${entry.ficheSlug}${entry.sectionId ? `?section=${encodeURIComponent(entry.sectionId)}` : ''}`}
                    onClick={onClose}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Voir dans : {entry.ficheTitre}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>,
    document.body,
  );
}
