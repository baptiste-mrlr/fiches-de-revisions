import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { ContentIndex, Fiche, Flashcard, QcmQuestion, UserFavorites } from '../types';
import { getMatiereColors } from '../lib/palette';
import { InlineMarkdown } from './RichMarkdown';

interface ProfileFavoritesTabProps {
  index: ContentIndex;
  favorites?: UserFavorites;
  onToggleFavorite?: (kind: keyof UserFavorites, itemId: string) => void;
}

type FavFilter = 'all' | 'fiches' | 'flashcards' | 'qcm';

interface ResolvedCard {
  card: Flashcard;
  fiche: Fiche;
}

interface ResolvedQuestion {
  question: QcmQuestion;
  fiche: Fiche;
}

export function ProfileFavoritesTab({
  index,
  favorites,
  onToggleFavorite,
}: ProfileFavoritesTabProps) {
  const [query, setQuery] = useState('');
  const [matiereFilter, setMatiereFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState<FavFilter>('all');
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [revealedQcm, setRevealedQcm] = useState<Record<string, boolean>>({});

  const matiereBySlug = useMemo(
    () => new Map(index.matieres.map((m) => [m.slug, m])),
    [index.matieres],
  );

  const resolved = useMemo(() => {
    const ficheSet = new Set(favorites?.fiches ?? []);
    const cardSet = new Set(favorites?.flashcards ?? []);
    const qcmSet = new Set(favorites?.qcm ?? []);

    const favFiches: Fiche[] = [];
    const favCards: ResolvedCard[] = [];
    const favQuestions: ResolvedQuestion[] = [];

    for (const fiche of index.fiches) {
      if (ficheSet.has(fiche.id)) {
        favFiches.push(fiche);
      }
      for (const card of fiche.flashcards) {
        if (cardSet.has(card.id)) {
          favCards.push({ card, fiche });
        }
      }
      for (const question of fiche.qcm) {
        if (qcmSet.has(question.id)) {
          favQuestions.push({ question, fiche });
        }
      }
    }

    return { favFiches, favCards, favQuestions };
  }, [index.fiches, favorites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const fiches = resolved.favFiches.filter((f) => {
      if (matiereFilter !== 'all' && f.matiere !== matiereFilter) return false;
      if (
        q &&
        !f.titre.toLowerCase().includes(q) &&
        !f.chapitre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const cards = resolved.favCards.filter(({ card, fiche }) => {
      if (matiereFilter !== 'all' && fiche.matiere !== matiereFilter) return false;
      if (
        q &&
        !card.recto.toLowerCase().includes(q) &&
        !card.verso.toLowerCase().includes(q) &&
        !fiche.titre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const questions = resolved.favQuestions.filter(({ question, fiche }) => {
      if (matiereFilter !== 'all' && fiche.matiere !== matiereFilter) return false;
      if (
        q &&
        !question.question.toLowerCase().includes(q) &&
        !question.explication.toLowerCase().includes(q) &&
        !fiche.titre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return { fiches, cards, questions };
  }, [resolved, query, matiereFilter]);

  const totalCount =
    resolved.favFiches.length + resolved.favCards.length + resolved.favQuestions.length;

  const showFiches = kindFilter === 'all' || kindFilter === 'fiches';
  const showCards = kindFilter === 'all' || kindFilter === 'flashcards';
  const showQcm = kindFilter === 'all' || kindFilter === 'qcm';

  const visibleCount =
    (showFiches ? filtered.fiches.length : 0) +
    (showCards ? filtered.cards.length : 0) +
    (showQcm ? filtered.questions.length : 0);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher dans mes favoris…"
              className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm sm:text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <select
            value={matiereFilter}
            onChange={(e) => setMatiereFilter(e.target.value)}
            aria-label="Filtrer les favoris par matière"
            className="h-11 appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-8 pl-3 text-sm sm:text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 0.65rem center',
              backgroundSize: '1rem',
            }}
          >
            <option value="all">Toutes les matières</option>
            {index.matieres.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.nomCourt}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Tout (${totalCount})` },
              { id: 'fiches', label: `Fiches (${resolved.favFiches.length})` },
              { id: 'flashcards', label: `Flashcards (${resolved.favCards.length})` },
              { id: 'qcm', label: `QCM (${resolved.favQuestions.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                kindFilter === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {totalCount === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Star className="mx-auto h-9 w-9 text-amber-300 dark:text-amber-500/60" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            Aucun favori épinglé pour le moment
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Clique sur l’icône étoile (⭐) d’une fiche, d’une flashcard ou d’une question QCM pour la retrouver instantanément ici.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Parcourir mes fiches
          </Link>
        </div>
      ) : visibleCount === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Aucun favori ne correspond à ces filtres.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Fiches favorites */}
          {showFiches && filtered.fiches.length > 0 ? (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <FileText className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                Fiches épinglées ({filtered.fiches.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filtered.fiches.map((fiche) => {
                  const mat = matiereBySlug.get(fiche.matiere);
                  const colors = getMatiereColors(mat?.couleur ?? 'indigo');
                  return (
                    <article
                      key={fiche.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold ${colors.badge}`}>
                          {mat?.nomCourt ?? fiche.matiere}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {fiche.titre}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {fiche.chapitre} · {fiche.duree_lecture} min
                        </p>
                        <Link
                          to={`/matiere/${fiche.matiere}/${fiche.slug}`}
                          className="inline-flex items-center gap-1 pt-0.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          Ouvrir la fiche
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                      {onToggleFavorite ? (
                        <button
                          type="button"
                          onClick={() => onToggleFavorite('fiches', fiche.id)}
                          aria-label="Retirer des favoris"
                          title="Retirer des favoris"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-500 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-500 dark:border-amber-800 dark:bg-amber-950/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Flashcards favorites */}
          {showCards && filtered.cards.length > 0 ? (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <Layers className="h-4 w-4 text-violet-500" aria-hidden="true" />
                Flashcards épinglées ({filtered.cards.length})
              </h2>
              <div className="space-y-3">
                {filtered.cards.map(({ card, fiche }) => {
                  const mat = matiereBySlug.get(fiche.matiere);
                  const colors = getMatiereColors(mat?.couleur ?? 'indigo');
                  const isRevealed = Boolean(revealedCards[card.id]);
                  return (
                    <article
                      key={card.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${colors.badge}`}>
                            {mat?.nomCourt ?? fiche.matiere}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {card.tag}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/matiere/${fiche.matiere}/${fiche.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            Fiche
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                          {onToggleFavorite ? (
                            <button
                              type="button"
                              onClick={() => onToggleFavorite('flashcards', card.id)}
                              aria-label="Retirer cette flashcard des favoris"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <InlineMarkdown content={card.recto} />
                      </p>

                      {isRevealed ? (
                        <div className="mt-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs sm:text-sm text-slate-800 dark:border-indigo-900/60 dark:bg-indigo-950/35 dark:text-slate-200">
                          <InlineMarkdown content={card.verso} />
                        </div>
                      ) : null}

                      <button
                        type="button"
                        onClick={() =>
                          setRevealedCards((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                        }
                        className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        {isRevealed ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            Masquer la réponse
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Afficher la réponse
                          </>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* QCM favoris */}
          {showQcm && filtered.questions.length > 0 ? (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                Questions QCM épinglées ({filtered.questions.length})
              </h2>
              <div className="space-y-3">
                {filtered.questions.map(({ question, fiche }) => {
                  const mat = matiereBySlug.get(fiche.matiere);
                  const colors = getMatiereColors(mat?.couleur ?? 'indigo');
                  const isRevealed = Boolean(revealedQcm[question.id]);
                  const correctOption = question.options[question.reponse_index] ?? '';
                  return (
                    <article
                      key={question.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${colors.badge}`}>
                          {mat?.nomCourt ?? fiche.matiere}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/matiere/${fiche.matiere}/${fiche.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            Fiche
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                          {onToggleFavorite ? (
                            <button
                              type="button"
                              onClick={() => onToggleFavorite('qcm', question.id)}
                              aria-label="Retirer cette question des favoris"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        <InlineMarkdown content={question.question} />
                      </p>

                      {isRevealed ? (
                        <div className="mt-2.5 space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs sm:text-sm dark:border-emerald-900/60 dark:bg-emerald-950/35">
                          <p className="font-bold text-emerald-800 dark:text-emerald-200">
                            Bonne réponse : <InlineMarkdown content={correctOption} />
                          </p>
                          <p className="text-slate-700 dark:text-slate-300">
                            <InlineMarkdown content={question.explication} />
                          </p>
                        </div>
                      ) : null}

                      <button
                        type="button"
                        onClick={() =>
                          setRevealedQcm((prev) => ({ ...prev, [question.id]: !prev[question.id] }))
                        }
                        className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {isRevealed ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            Masquer la correction
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Afficher la correction
                          </>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
