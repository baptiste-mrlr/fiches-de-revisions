import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Search, X } from 'lucide-react';
import type { Fiche, Matiere } from '../types';

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
  fiches: Fiche[];
  matieres: Matiere[];
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function buildSnippet(searchText: string, queryNorm: string): string {
  const textNorm = normalize(searchText);
  const idx = textNorm.indexOf(queryNorm);
  if (idx === -1) {
    return searchText.slice(0, 140) + (searchText.length > 140 ? '…' : '');
  }
  const start = Math.max(0, idx - 45);
  const end = Math.min(searchText.length, idx + queryNorm.length + 95);
  return (start > 0 ? '…' : '') + searchText.slice(start, end) + (end < searchText.length ? '…' : '');
}

export function SearchDialog({ open, onClose, fiches, matieres }: SearchDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();

  const matiereBySlug = useMemo(
    () => new Map(matieres.map((m) => [m.slug, m])),
    [matieres],
  );

  // Open / close native modal dialog cleanly
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Sync React state when browser closes dialog (Esc / backdrop / form)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // Mandatory fallback for browsers without <dialog closedby="any"> support
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isDialogContent) {
        dialog.close();
      }
    };

    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) {
      return fiches.slice(0, 8).map((fiche) => ({
        fiche,
        matiere: matiereBySlug.get(fiche.matiere),
        snippet: `${fiche.chapitre} — ${fiche.mots_cles.slice(0, 4).join(' · ')}`,
      }));
    }

    const terms = q.split(/\s+/).filter(Boolean);
    return fiches
      .map((fiche) => {
        const mat = matiereBySlug.get(fiche.matiere);
        const haystack = normalize(
          [
            fiche.titre,
            fiche.chapitre,
            mat?.nom ?? '',
            ...fiche.mots_cles,
            ...fiche.auteurs,
            fiche.searchText,
          ].join(' '),
        );
        const matchesAll = terms.every((t) => haystack.includes(t));
        if (!matchesAll) return null;

        let score = 0;
        if (normalize(fiche.titre).includes(q)) score += 10;
        if (fiche.mots_cles.some((k) => normalize(k).includes(q))) score += 6;
        if (fiche.auteurs.some((a) => normalize(a).includes(q))) score += 5;
        if (mat && normalize(mat.nom).includes(q)) score += 4;

        return {
          fiche,
          matiere: mat,
          score,
          snippet: buildSnippet(fiche.searchText, terms[0]),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.score - a.score);
  }, [fiches, matiereBySlug, query]);

  const goToFiche = (fiche: Fiche) => {
    dialogRef.current?.close();
    navigate(`/matiere/${fiche.matiere}/${fiche.slug}`);
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="search-dialog-title"
      className="m-auto mt-12 w-[calc(100%-1.5rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <h1 id="search-dialog-title" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Recherche globale dans les fiches L3 MDO
        </h1>
        <form method="dialog">
          <button
            type="submit"
            aria-label="Fermer la recherche"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((prev) => Math.min(prev + 1, Math.max(results.length - 1, 0)));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) => Math.max(prev - 1, 0));
            } else if (e.key === 'Enter' && results[activeIndex]) {
              e.preventDefault();
              goToFiche(results[activeIndex].fiche);
            }
          }}
          placeholder="Titre, matière, mot-clé, auteur (ex : VAN, Fisher, Société Générale, CDD…)"
          aria-label="Rechercher une notion, un auteur, une formule ou un chapitre"
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
        />
      </div>

      <div className="max-h-[55dvh] overflow-y-auto p-2">
        {results.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Aucune fiche ne correspond à « {query} ».
          </p>
        ) : (
          <ul className="space-y-1">
            {results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <li key={item.fiche.id}>
                  <button
                    type="button"
                    onClick={() => goToFiche(item.fiche)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`w-full rounded-xl px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-100'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-semibold text-sm">
                        <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        {item.fiche.titre}
                      </span>
                      {item.matiere ? (
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.matiere.nomCourt}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.snippet}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="hidden sm:flex items-center justify-between border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>Navigation : ↑ ↓ puis Entrée</span>
        <span>Fermer : Échap</span>
      </div>
    </dialog>
  );
}
