import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, RotateCcw, Shuffle } from 'lucide-react';
import type { Flashcard, FlashcardStatut } from '../types';
import { InlineMarkdown } from './RichMarkdown';

interface FlashcardsDeckProps {
  cards: Flashcard[];
  flashcardStatus: Record<string, FlashcardStatut>;
  onSetStatus: (cardId: string, status: FlashcardStatut) => void;
}

export function FlashcardsDeck({ cards, flashcardStatus, onSetStatus }: FlashcardsDeckProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'review'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const tags = useMemo(() => [...new Set(cards.map((c) => c.tag))], [cards]);

  const filteredCards = useMemo(() => {
    let list = cards.filter((c) => {
      if (filterMode === 'review' && flashcardStatus[c.id] === 'maitrise') return false;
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (document.querySelector('dialog[open]')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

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
            À revoir uniquement ({cards.length - masteredCount})
          </button>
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

        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-medium">
            Maîtrisées : <strong className="text-emerald-600 dark:text-emerald-400">{masteredCount}</strong>/{cards.length}
          </span>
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
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? 'Afficher la question (recto)' : 'Afficher la réponse (verso)'}
            className="group relative flex min-h-[260px] w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                {currentCard.tag}
              </span>
              <span className="text-xs font-medium text-slate-400">
                Carte {safeIndex + 1} / {filteredCards.length} · {flipped ? 'Verso (Réponse)' : 'Recto (Question)'}
              </span>
            </div>

            <div className="my-6 text-base font-medium leading-relaxed text-slate-900 sm:text-lg dark:text-slate-100">
              <InlineMarkdown content={flipped ? currentCard.verso : currentCard.recto} />
            </div>

            <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                <span className="hidden sm:inline">Cliquer / toucher ou appuyer sur Espace pour retourner</span>
                <span className="sm:hidden">Toucher la carte pour retourner</span>
              </span>
              {flashcardStatus[currentCard.id] === 'maitrise' ? (
                <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">✓ Maîtrisée</span>
              ) : (
                <span className="shrink-0 font-medium text-amber-600 dark:text-amber-400">À revoir</span>
              )}
            </div>
          </button>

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
              onClick={() => {
                onSetStatus(currentCard.id, 'a_revoir');
                if (safeIndex < filteredCards.length - 1) goNext();
              }}
              className="min-h-11 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
            >
              À revoir
            </button>
            <button
              type="button"
              onClick={() => {
                onSetStatus(currentCard.id, 'maitrise');
                if (safeIndex < filteredCards.length - 1) goNext();
              }}
              className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              Je maîtrise
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
