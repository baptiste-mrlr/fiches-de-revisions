import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookMarked,
  Calculator,
  Clock,
  FileText,
  Keyboard,
  Landmark,
  LayoutDashboard,
  Moon,
  Plus,
  Printer,
  ScrollText,
  Search,
  Sun,
  Timer,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import type { Fiche, Matiere, ThemePreference } from '../types';
import { extractGlossaryEntries } from '../lib/glossaryExtractor';

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
  fiches: Fiche[];
  matieres: Matiere[];
  isAdmin?: boolean;
  onChangeTheme?: (theme: ThemePreference) => void;
  onTogglePomodoro?: () => void;
  onOpenShortcuts?: () => void;
  onOpenNewFiche?: () => void;
}

const RECENT_SEARCHES_KEY = 'revisel3_recent_searches_v1';

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term: string): string[] {
  const clean = term.trim();
  if (clean.length < 2) return loadRecentSearches();
  const next = [clean, ...loadRecentSearches().filter((t) => normalize(t) !== normalize(clean))].slice(0, 5);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures
  }
  return next;
}

function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore storage failures
  }
}

function buildSnippet(searchText: string, queryNorm: string): string {
  const textNorm = normalize(searchText);
  const idx = textNorm.indexOf(queryNorm);
  if (idx === -1) {
    return searchText.slice(0, 130) + (searchText.length > 130 ? '…' : '');
  }
  const start = Math.max(0, idx - 40);
  const end = Math.min(searchText.length, idx + queryNorm.length + 90);
  return (start > 0 ? '…' : '') + searchText.slice(start, end) + (end < searchText.length ? '…' : '');
}

function HighlightText({ text, query }: { text: string; query: string }): ReactNode {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const firstToken = escaped.split(/\s+/)[0];
  if (!firstToken || firstToken.length < 2) return text;
  const parts = text.split(new RegExp(`(${firstToken})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        normalize(part) === normalize(q.split(/\s+/)[0]) ? (
          <mark
            key={i}
            className="rounded bg-amber-200/80 px-0.5 text-slate-950 dark:bg-amber-400/35 dark:text-amber-100"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

interface PaletteItem {
  id: string;
  group: 'fiches' | 'glossaire' | 'actions';
  title: string;
  subtitle?: string;
  badge?: string;
  icon: ReactNode;
  onSelect: () => void;
}

export function SearchDialog({
  open,
  onClose,
  fiches,
  matieres,
  isAdmin = false,
  onChangeTheme,
  onTogglePomodoro,
  onOpenShortcuts,
  onOpenNewFiche,
}: SearchDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const navigate = useNavigate();

  const matiereBySlug = useMemo(
    () => new Map(matieres.map((m) => [m.slug, m])),
    [matieres],
  );

  const glossaryEntries = useMemo(
    () => extractGlossaryEntries(fiches, matieres),
    [fiches, matieres],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      setQuery('');
      setActiveIndex(0);
      setRecentSearches(loadRecentSearches());
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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

  const quickActions = useMemo<PaletteItem[]>(() => {
    const run = (fn: () => void) => () => {
      dialogRef.current?.close();
      fn();
    };

    const items: PaletteItem[] = [
      {
        id: 'act-glossaire',
        group: 'actions',
        title: 'Ouvrir le Glossaire & Formulaire A–Z',
        subtitle: 'Définitions, auteurs, arrêts et formules',
        icon: <BookMarked className="h-4 w-4 text-indigo-500" aria-hidden="true" />,
        onSelect: run(() => navigate('/glossaire')),
      },
      {
        id: 'act-profil',
        group: 'actions',
        title: 'Mon Profil & Statistiques',
        subtitle: 'Série, notes, surlignages, sécurité',
        icon: <UserCog className="h-4 w-4 text-indigo-500" aria-hidden="true" />,
        onSelect: run(() => navigate('/profil')),
      },
    ];

    if (onChangeTheme) {
      items.push(
        {
          id: 'act-theme-light',
          group: 'actions',
          title: 'Passer en thème Clair',
          icon: <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />,
          onSelect: run(() => onChangeTheme('light')),
        },
        {
          id: 'act-theme-sepia',
          group: 'actions',
          title: 'Passer en thème Sépia / Papier',
          icon: <ScrollText className="h-4 w-4 text-amber-700" aria-hidden="true" />,
          onSelect: run(() => onChangeTheme('sepia')),
        },
        {
          id: 'act-theme-dark',
          group: 'actions',
          title: 'Passer en thème Sombre',
          icon: <Moon className="h-4 w-4 text-indigo-400" aria-hidden="true" />,
          onSelect: run(() => onChangeTheme('dark')),
        },
      );
    }

    if (onTogglePomodoro) {
      items.push({
        id: 'act-pomodoro',
        group: 'actions',
        title: 'Ouvrir / Masquer le minuteur Pomodoro',
        icon: <Timer className="h-4 w-4 text-emerald-500" aria-hidden="true" />,
        onSelect: run(onTogglePomodoro),
      });
    }

    items.push({
      id: 'act-print',
      group: 'actions',
      title: 'Imprimer / Exporter la page en PDF',
      icon: <Printer className="h-4 w-4 text-slate-500" aria-hidden="true" />,
      onSelect: run(() => window.setTimeout(() => window.print(), 120)),
    });

    if (onOpenShortcuts) {
      items.push({
        id: 'act-shortcuts',
        group: 'actions',
        title: 'Guide des raccourcis clavier (?)',
        icon: <Keyboard className="h-4 w-4 text-slate-500" aria-hidden="true" />,
        onSelect: run(onOpenShortcuts),
      });
    }

    if (isAdmin) {
      items.push({
        id: 'act-admin',
        group: 'actions',
        title: 'Tableau de bord Admin (/admin)',
        icon: <LayoutDashboard className="h-4 w-4 text-indigo-600" aria-hidden="true" />,
        onSelect: run(() => navigate('/admin')),
      });
      if (onOpenNewFiche) {
        items.push({
          id: 'act-new-fiche',
          group: 'actions',
          title: 'Créer une nouvelle fiche de cours',
          icon: <Plus className="h-4 w-4 text-indigo-600" aria-hidden="true" />,
          onSelect: run(onOpenNewFiche),
        });
      }
    }

    return items;
  }, [navigate, isAdmin, onChangeTheme, onTogglePomodoro, onOpenShortcuts, onOpenNewFiche]);

  const flatItems = useMemo<PaletteItem[]>(() => {
    const q = normalize(query.trim());
    if (!q) {
      const topFiches: PaletteItem[] = fiches.slice(0, 5).map((fiche) => {
        const mat = matiereBySlug.get(fiche.matiere);
        return {
          id: `f-${fiche.id}`,
          group: 'fiches',
          title: fiche.titre,
          subtitle: `${fiche.chapitre} — ${fiche.mots_cles.slice(0, 4).join(' · ')}`,
          badge: mat?.nomCourt,
          icon: <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />,
          onSelect: () => {
            dialogRef.current?.close();
            navigate(`/matiere/${fiche.matiere}/${fiche.slug}`);
          },
        };
      });
      return [...topFiches, ...quickActions];
    }

    const terms = q.split(/\s+/).filter(Boolean);

    const matchedFiches: PaletteItem[] = fiches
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
        if (!terms.every((t) => haystack.includes(t))) return null;

        let score = 0;
        if (normalize(fiche.titre).includes(q)) score += 10;
        if (fiche.mots_cles.some((k) => normalize(k).includes(q))) score += 6;
        if (fiche.auteurs.some((a) => normalize(a).includes(q))) score += 5;
        if (mat && normalize(mat.nom).includes(q)) score += 4;

        return {
          score,
          item: {
            id: `f-${fiche.id}`,
            group: 'fiches' as const,
            title: fiche.titre,
            subtitle: buildSnippet(fiche.searchText, terms[0]),
            badge: mat?.nomCourt,
            icon: <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />,
            onSelect: () => {
              setRecentSearches(saveRecentSearch(query));
              dialogRef.current?.close();
              navigate(`/matiere/${fiche.matiere}/${fiche.slug}`);
            },
          },
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.item);

    const matchedGlossary: PaletteItem[] = glossaryEntries
      .filter((entry) => {
        const hay = normalize(entry.searchText);
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 6)
      .map((entry) => ({
        id: `g-${entry.id}`,
        group: 'glossaire',
        title: entry.title,
        subtitle: `${entry.ficheTitre}${entry.sectionTitle ? ` · ${entry.sectionTitle}` : ''}`,
        badge: entry.matiereNom,
        icon:
          entry.type === 'formule' ? (
            <Calculator className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : entry.type === 'auteur' ? (
            <Landmark className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-400" aria-hidden="true" />
          ) : (
            <BookMarked className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          ),
        onSelect: () => {
          setRecentSearches(saveRecentSearch(query));
          dialogRef.current?.close();
          const target = entry.sectionId
            ? `/matiere/${entry.matiereSlug}/${entry.ficheSlug}?section=${encodeURIComponent(entry.sectionId)}`
            : `/matiere/${entry.matiereSlug}/${entry.ficheSlug}`;
          navigate(target);
        },
      }));

    const matchedActions = quickActions.filter((a) => {
      const hay = normalize(`${a.title} ${a.subtitle ?? ''}`);
      return terms.every((t) => hay.includes(t));
    });

    return [...matchedFiches, ...matchedGlossary, ...matchedActions];
  }, [fiches, matiereBySlug, glossaryEntries, quickActions, query, navigate]);

  const groupLabels: Record<PaletteItem['group'], string> = {
    fiches: 'Fiches de cours',
    glossaire: 'Glossaire : Définitions, Auteurs & Formules',
    actions: 'Actions rapides',
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="search-dialog-title"
      className="m-auto mt-10 sm:mt-14 w-[calc(100%-1.5rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
        <h1 id="search-dialog-title" className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          Palette de commandes &amp; Recherche globale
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
              setActiveIndex((prev) => Math.min(prev + 1, Math.max(flatItems.length - 1, 0)));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) => Math.max(prev - 1, 0));
            } else if (e.key === 'Enter' && flatItems[activeIndex]) {
              e.preventDefault();
              flatItems[activeIndex].onSelect();
            }
          }}
          placeholder="Chercher un cours, une formule, ou lancer une action (Sépia, Pomodoro…)"
          aria-label="Rechercher une notion ou lancer une action"
          className="min-w-0 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
        />
      </div>

      {!query.trim() && recentSearches.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Récentes :
            </span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  setActiveIndex(0);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                {term}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              clearRecentSearches();
              setRecentSearches([]);
            }}
            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-500"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            Effacer
          </button>
        </div>
      ) : null}

      <div className="max-h-[55dvh] overflow-y-auto p-2">
        {flatItems.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Aucun résultat ni action pour « {query} ».
          </p>
        ) : (
          <div className="space-y-2">
            {(['fiches', 'glossaire', 'actions'] as const).map((groupKey) => {
              const groupEntries = flatItems
                .map((item, globalIdx) => ({ item, globalIdx }))
                .filter(({ item }) => item.group === groupKey);
              if (groupEntries.length === 0) return null;

              return (
                <div key={groupKey}>
                  <p className="px-3 pt-1.5 pb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    {groupLabels[groupKey]}
                  </p>
                  <ul className="space-y-0.5">
                    {groupEntries.map(({ item, globalIdx }) => {
                      const isSelected = globalIdx === activeIndex;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={item.onSelect}
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            className={`w-full rounded-xl px-3.5 py-2 text-left transition ${
                              isSelected
                                ? 'bg-indigo-50 text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-100'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold">
                                {item.icon}
                                <span className="truncate">
                                  <HighlightText text={item.title} query={query} />
                                </span>
                              </span>
                              {item.badge ? (
                                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {item.badge}
                                </span>
                              ) : null}
                            </div>
                            {item.subtitle ? (
                              <p className="mt-0.5 line-clamp-1 pl-6 text-xs text-slate-500 dark:text-slate-400">
                                <HighlightText text={item.subtitle} query={query} />
                              </p>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="hidden sm:flex items-center justify-between border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>Navigation : ↑ ↓ puis Entrée</span>
        <span>Fermer : Échap</span>
      </div>
    </dialog>
  );
}
