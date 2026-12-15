import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  Calculator,
  Check,
  Copy,
  Landmark,
  Search,
  Sparkles,
} from 'lucide-react';
import type { ContentIndex } from '../types';
import { extractGlossaryEntries, type GlossaryEntryType } from '../lib/glossaryExtractor';
import { getMatiereColors } from '../lib/palette';
import { InlineMarkdown, RichMarkdown } from '../components/RichMarkdown';

interface GlossaryPageProps {
  index: ContentIndex;
}

const TYPE_CONFIG: Record<
  GlossaryEntryType,
  { label: string; shortLabel: string; Icon: typeof BookMarked; badgeCls: string }
> = {
  definition: {
    label: 'Définition',
    shortLabel: 'Définitions',
    Icon: BookMarked,
    badgeCls: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-200',
  },
  auteur: {
    label: 'Auteur / Jurisprudence',
    shortLabel: 'Auteurs & Arrêts',
    Icon: Landmark,
    badgeCls: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-200',
  },
  formule: {
    label: 'Formule & Calcul',
    shortLabel: 'Formules',
    Icon: Calculator,
    badgeCls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
  },
};

export function GlossaryPage({ index }: GlossaryPageProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | GlossaryEntryType>('all');
  const [matiereFilter, setMatiereFilter] = useState<string>('all');
  const [letterFilter, setLetterFilter] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allEntries = useMemo(
    () => extractGlossaryEntries(index.fiches, index.matieres),
    [index.fiches, index.matieres],
  );

  const countsByType = useMemo(() => {
    const counts = { definition: 0, auteur: 0, formule: 0 };
    for (const e of allEntries) counts[e.type] += 1;
    return counts;
  }, [allEntries]);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const e of allEntries) {
      if (typeFilter !== 'all' && e.type !== typeFilter) continue;
      if (matiereFilter !== 'all' && e.matiereSlug !== matiereFilter) continue;
      set.add(e.letter);
    }
    return Array.from(set).sort((a, b) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)));
  }, [allEntries, typeFilter, matiereFilter]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (matiereFilter !== 'all' && e.matiereSlug !== matiereFilter) return false;
      if (letterFilter !== 'ALL' && e.letter !== letterFilter) return false;
      if (q && !e.searchText.includes(q)) return false;
      return true;
    });
  }, [allEntries, query, typeFilter, matiereFilter, letterFilter]);

  const handleCopy = async (id: string, title: string, content: string) => {
    try {
      await navigator.clipboard.writeText(`${title}\n${content.trim()}`);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400">
          Tableau de bord
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Glossaire &amp; Formulaire
        </span>
      </div>

      {/* Hero Header */}
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-indigo-50/90 via-white to-emerald-50/60 p-5 sm:p-7 shadow-xs dark:border-slate-800 dark:from-indigo-950/35 dark:via-slate-900 dark:to-emerald-950/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Index automatique L3 MDO
            </span>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              Glossaire, Auteurs &amp; Formules
            </h1>
            <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Toutes les définitions exactes, jurisprudences, théoriciens et formules LaTeX extraits automatiquement de tes {index.fiches.length} fiches publiées.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-xl border border-blue-200 bg-white/90 px-3 py-1.5 text-blue-800 dark:border-blue-900/60 dark:bg-slate-900 dark:text-blue-200">
              {countsByType.definition} définitions
            </span>
            <span className="rounded-xl border border-purple-200 bg-white/90 px-3 py-1.5 text-purple-800 dark:border-purple-900/60 dark:bg-slate-900 dark:text-purple-200">
              {countsByType.auteur} auteurs / arrêts
            </span>
            <span className="rounded-xl border border-emerald-200 bg-white/90 px-3 py-1.5 text-emerald-800 dark:border-emerald-900/60 dark:bg-slate-900 dark:text-emerald-200">
              {countsByType.formule} formules
            </span>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une notion, un auteur, une formule…"
              className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm sm:text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <select
            value={matiereFilter}
            onChange={(e) => {
              setMatiereFilter(e.target.value);
              setLetterFilter('ALL');
            }}
            aria-label="Filtrer par matière"
            className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">Toutes les matières</option>
            {index.matieres.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.nomCourt}
              </option>
            ))}
          </select>
        </div>

        {/* Type Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setTypeFilter('all');
              setLetterFilter('ALL');
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              typeFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Tout ({allEntries.length})
          </button>
          {(Object.keys(TYPE_CONFIG) as GlossaryEntryType[]).map((t) => {
            const cfg = TYPE_CONFIG[t];
            const Icon = cfg.Icon;
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTypeFilter(t);
                  setLetterFilter('ALL');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  typeFilter === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {cfg.shortLabel} ({countsByType[t]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Alphabet bar */}
        {availableLetters.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setLetterFilter('ALL')}
              className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                letterFilter === 'ALL'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              A–Z
            </button>
            {availableLetters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => setLetterFilter(letter)}
                className={`min-w-7 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  letterFilter === letter
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {/* Results */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Aucune entrée ne correspond à ces filtres.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Essaie un autre mot-clé ou réinitialise la lettre sélectionnée.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredEntries.map((entry) => {
            const cfg = TYPE_CONFIG[entry.type];
            const Icon = cfg.Icon;
            const matColors = getMatiereColors(entry.matiereCouleur);
            const targetUrl = entry.sectionId
              ? `/matiere/${entry.matiereSlug}/${entry.ficheSlug}?section=${encodeURIComponent(entry.sectionId)}`
              : `/matiere/${entry.matiereSlug}/${entry.ficheSlug}`;

            return (
              <article
                key={entry.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${cfg.badgeCls}`}
                      >
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {cfg.label}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${matColors.badge}`}
                      >
                        {entry.matiereNom}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopy(entry.id, entry.title, entry.content)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                          Copié
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          Copier
                        </>
                      )}
                    </button>
                  </div>

                  <h2 className="mt-2.5 text-base font-bold text-slate-900 dark:text-slate-50">
                    <InlineMarkdown content={entry.title} />
                  </h2>

                  <div className="mt-2 text-xs sm:text-sm [&_.fiche-prose]:text-sm">
                    <RichMarkdown markdown={entry.content} />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                  <span className="truncate text-slate-500 dark:text-slate-400">
                    {entry.ficheTitre}
                  </span>
                  <Link
                    to={targetUrl}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <span>Voir dans le cours</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
