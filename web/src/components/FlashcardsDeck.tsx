import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, RotateCcw, Shuffle, Star } from 'lucide-react';
import type { Flashcard, FlashcardStatut } from '../types';
import { getTodayLocalIso } from '../lib/storage';
import { InlineMarkdown } from './RichMarkdown';

const FC_DAILY_KEY = 'revisel3_fc_reviewed_today_v1';

function loadFcReviewedToday(): number {
  try {
    const raw = localStorage.getItem(FC_DAILY_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    return parsed.date === getTodayLocalIso() ? Number(parsed.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveFcReviewedToday(count: number): void {
  try {
    localStorage.setItem(FC_DAILY_KEY, JSON.stringify({ date: getTodayLocalIso(), count }));
  } catch {
    // Ignore storage errors
  }
}

interface FlashcardsDeckProps {
  cards: Flashcard[];
  flashcardStatus: Record<string, FlashcardStatut>;
  onSetStatus: (cardId: string, status: FlashcardStatut) => void;
  favoriteCardIds?: string[];
  onToggleFavoriteCard?: (cardId: string) => void;
}

const SWIPE_THRESHOLD = 85;

export function FlashcardsDeck({
  cards,
  flashcardStatus,
  onSetStatus,
  favoriteCardIds = [],
  onToggleFavoriteCard,
}: FlashcardsDeckProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'review' | 'favorites'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewedToday, setReviewedToday] = useState<number>(() => loadFcReviewedToday());

  const bumpReviewedToday = useCallback(() => {
    setReviewedToday((prev) => {
      const next = prev + 1;
      saveFcReviewedToday(next);
      return next;
    });
  }, []);

  // Touch swipe state
  const touchStartRef = useRef<{ x: number; y: number; lockedAxis: 'x' | 'y' | null } | null>(null);
  const [swipeDx, setSwipeDx] = useState(0);
  const didSwipeRef = useRef(false);

  const tags = useMemo(() => [...new Set(cards.map((c) => c.tag))], [cards]);

  const favoriteSet = useMemo(() => new Set(favoriteCardIds), [favoriteCardIds]);
  const favoriteInDeckCount = useMemo(
    () => cards.filter((c) => favoriteSet.has(c.id)).length,
    [cards, favoriteSet],
  );

  const filteredCards = useMemo(() => {
    let list = cards.filter((c) => {
      if (filterMode === 'review' && flashcardStatus[c.id] === 'maitrise') return false;
      if (filterMode === 'favorites' && !favoriteSet.has(c.id)) return false;
      if (selectedTag !== 'ALL' && c.tag !== selectedTag) return false;
      return true;
    });

    if (shuffledOrder) {
      const rank = new Map(shuffledOrder.map((id, i) => [id, i]));
      list = [...list].sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
    }
    return list;
  }, [cards, filterMode, selectedTag, flashcardStatus, shuffledOrder]);

  const safeIndex = Math.min(currentIndex, Math.max(filteredCards.length - 1, 0));
  const currentCard = filteredCards[safeIndex];

  const masteredCount = useMemo(
    () => cards.filter((c) => flashcardStatus[c.id] === 'maitrise').length,
    [cards, flashcardStatus],
  );

  const goPrev = useCallback(() => {
    setFlipped(false);
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const goNext = useCallback(() => {
    setFlipped(false);
    setCurrentIndex((prev) => Math.min(prev + 1, Math.max(filteredCards.length - 1, 0)));
  }, [filteredCards.length]);

  const handleMarkStatus = useCallback(
    (cardId: string, status: FlashcardStatut, advance = true) => {
      onSetStatus(cardId, status);
      bumpReviewedToday();
      if (advance) {
        setFlipped(false);
        setCurrentIndex((prev) => Math.min(prev + 1, Math.max(filteredCards.length - 1, 0)));
      }
    },
    [onSetStatus, bumpReviewedToday, filteredCards.length],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (document.querySelector('[role="dialog"]')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === '1' && currentCard) {
        e.preventDefault();
        handleMarkStatus(currentCard.id, 'a_revoir', true);
      } else if (e.key === '2' && currentCard) {
        e.preventDefault();
        handleMarkStatus(currentCard.id, 'maitrise', true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, currentCard, handleMarkStatus]);

  const handleShuffle = () => {
    const ids = [...cards.map((c) => c.id)];
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCurrentIndex(0);
    setFlipped(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, lockedAxis: null };
    didSwipeRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (!start.lockedAxis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      start.lockedAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }

    if (start.lockedAxis === 'x') {
      didSwipeRef.current = true;
      setSwipeDx(Math.max(-160, Math.min(160, dx)));
    }
  };

  const handleTouchEnd = () => {
    const start = touchStartRef.current;
    touchStartRef.current = null;

    if (start?.lockedAxis === 'x' && currentCard) {
      if (swipeDx >= SWIPE_THRESHOLD) {
        handleMarkStatus(currentCard.id, 'maitrise', safeIndex < filteredCards.length - 1);
      } else if (swipeDx <= -SWIPE_THRESHOLD) {
        handleMarkStatus(currentCard.id, 'a_revoir', safeIndex < filteredCards.length - 1);
      }
    }
    setSwipeDx(0);
    window.setTimeout(() => {
      didSwipeRef.current = false;
    }, 60);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setCurrentIndex(0);
              setFlipped(false);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Toutes ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterMode('review');
              setCurrentIndex(0);
              setFlipped(false);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === 'review'
                ? 'bg-amber-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            À revoir ({cards.length - masteredCount})
          </button>
          {onToggleFavoriteCard ? (
            <button
              type="button"
              onClick={() => {
                setFilterMode('favorites');
                setCurrentIndex(0);
                setFlipped(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === 'favorites'
                  ? 'bg-amber-500 text-amber-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Favoris ({favoriteInDeckCount})
            </button>
          ) : null}
          <select
            aria-label="Filtrer par catégorie de carte"
            value={selectedTag}
            onChange={(e) => {
              setSelectedTag(e.target.value);
              setCurrentIndex(0);
              setFlipped(false);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Tous les tags</option>
            {tags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-medium">
            Maîtrisées : <strong className="text-emerald-600 dark:text-emerald-400">{masteredCount}</strong>/{cards.length}
          </span>
          {reviewedToday > 0 ? (
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {reviewedToday} vue{reviewedToday > 1 ? 's' : ''} aujourd’hui
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Mélanger
          </button>
        </div>
      </div>

      {!currentCard ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <p className="mt-3 font-semibold text-emerald-950 dark:text-emerald-200">
            Bravo ! Toutes les cartes de cette sélection sont marquées « Je maîtrise ».
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setSelectedTag('ALL');
              setCurrentIndex(0);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Revoir toutes les flashcards
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Barre de progression dans le paquet */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
              style={{ width: `${Math.round(((safeIndex + 1) / filteredCards.length) * 100)}%` }}
            />
          </div>

          <div
            className="perspective-1000 relative select-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {/* Swipe visual hints */}
            {Math.abs(swipeDx) > 22 ? (
              <div
                className={`pointer-events-none absolute top-4 z-20 rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-md ${
                  swipeDx > 0
                    ? 'left-4 bg-emerald-600 text-white'
                    : 'right-4 bg-amber-500 text-amber-950'
                }`}
              >
                {swipeDx > 0 ? '✓ Je maîtrise' : '↻ À revoir'}
              </div>
            ) : null}

            {onToggleFavoriteCard ? (
              <button
                type="button"
                onClick={() => onToggleFavoriteCard(currentCard.id)}
                aria-label={
                  favoriteSet.has(currentCard.id)
                    ? 'Retirer cette flashcard des favoris'
                    : 'Ajouter cette flashcard aux favoris'
                }
                title={favoriteSet.has(currentCard.id) ? 'Retirer des favoris' : 'Épingler en favori'}
                className={`absolute top-4 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
                  favoriteSet.has(currentCard.id)
                    ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-800 dark:bg-amber-950/60'
                    : 'border-slate-200 bg-white/90 text-slate-400 hover:text-amber-500 dark:border-slate-700 dark:bg-slate-800/90'
                }`}
              >
                <Star
                  className={`h-4 w-4 ${favoriteSet.has(currentCard.id) ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                if (didSwipeRef.current) return;
                setFlipped((f) => !f);
              }}
              aria-label={flipped ? 'Afficher la question (recto)' : 'Afficher la réponse (verso)'}
              style={{
                transform: swipeDx !== 0 ? `translateX(${swipeDx}px) rotate(${swipeDx * 0.04}deg)` : undefined,
                transition: swipeDx === 0 ? 'transform 200ms ease' : 'none',
              }}
              className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 rounded-2xl"
            >
              <div className={`flip-card-inner ${flipped ? 'is-flipped' : ''}`}>
                {/* Face Recto */}
                <div className="flip-card-face flex min-h-[265px] w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex w-full items-center justify-between gap-2 pr-10">
                    <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                      {currentCard.tag}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      Carte {safeIndex + 1} / {filteredCards.length} · Recto
                    </span>
                  </div>

                  <div className="my-6 text-base font-semibold leading-relaxed text-slate-900 sm:text-lg dark:text-slate-100">
                    <InlineMarkdown content={currentCard.recto} />
                  </div>

                  <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      <span className="hidden sm:inline">Cliquer ou appuyer sur Espace pour retourner</span>
                      <span className="sm:hidden">Toucher pour retourner · Glisser ↔ pour trier</span>
                    </span>
                    {flashcardStatus[currentCard.id] === 'maitrise' ? (
                      <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">✓ Maîtrisée</span>
                    ) : (
                      <span className="shrink-0 font-medium text-amber-600 dark:text-amber-400">À revoir</span>
                    )}
                  </div>
                </div>

                {/* Face Verso */}
                <div className="flip-card-face flip-card-back flex min-h-[265px] w-full flex-col justify-between rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-white p-5 shadow-sm sm:p-8 dark:border-indigo-900/70 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900">
                  <div className="flex w-full items-center justify-between gap-2 pr-10">
                    <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                      Réponse · {currentCard.tag}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      Carte {safeIndex + 1} / {filteredCards.length} · Verso
                    </span>
                  </div>

                  <div className="my-6 text-sm font-medium leading-relaxed text-slate-800 sm:text-base dark:text-slate-100">
                    <InlineMarkdown content={currentCard.verso} />
                  </div>

                  <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      <span className="hidden sm:inline">Cliquer ou Espace pour revenir au recto</span>
                      <span className="sm:hidden">Glisser à droite = Maîtrisée · gauche = À revoir</span>
                    </span>
                    {flashcardStatus[currentCard.id] === 'maitrise' ? (
                      <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">✓ Maîtrisée</span>
                    ) : (
                      <span className="shrink-0 font-medium text-amber-600 dark:text-amber-400">À revoir</span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={goPrev}
              disabled={safeIndex === 0}
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Précédente
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={safeIndex >= filteredCards.length - 1}
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 sm:mr-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Suivante
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleMarkStatus(currentCard.id, 'a_revoir', safeIndex < filteredCards.length - 1)}
              className="min-h-11 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
            >
              À revoir <kbd className="ml-1 hidden rounded border border-amber-400/50 px-1 font-mono text-[10px] sm:inline">1</kbd>
            </button>
            <button
              type="button"
              onClick={() => handleMarkStatus(currentCard.id, 'maitrise', safeIndex < filteredCards.length - 1)}
              className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              Je maîtrise <kbd className="ml-1 hidden rounded border border-white/35 px-1 font-mono text-[10px] sm:inline">2</kbd>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
