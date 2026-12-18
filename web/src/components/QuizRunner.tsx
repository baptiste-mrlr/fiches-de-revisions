import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Focus,
  ListChecks,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import type { QcmBestScore, QcmQuestion } from '../types';
import { InlineMarkdown } from './RichMarkdown';
import { ProgressRing } from './ProgressRing';

interface QuizRunnerProps {
  ficheId: string;
  questions: QcmQuestion[];
  bestScore?: QcmBestScore;
  onComplete: (score: number, total: number) => void;
  favoriteQuestionIds?: string[];
  onToggleFavoriteQuestion?: (questionId: string) => void;
}

type QuizDisplayMode = 'focus' | 'list';
const QUIZ_MODE_KEY = 'revisel3_quiz_mode_v1';

export function QuizRunner({
  ficheId,
  questions,
  bestScore,
  onComplete,
  favoriteQuestionIds = [],
  onToggleFavoriteQuestion,
}: QuizRunnerProps) {
  const [displayMode, setDisplayMode] = useState<QuizDisplayMode>(() => {
    try {
      return localStorage.getItem(QUIZ_MODE_KEY) === 'list' ? 'list' : 'focus';
    } catch {
      return 'focus';
    }
  });
  const [subsetIds, setSubsetIds] = useState<string[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [examMode, setExamMode] = useState(false);
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [recordedRun, setRecordedRun] = useState(false);
  const [focusIdx, setFocusIdx] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(QUIZ_MODE_KEY, displayMode);
    } catch {
      // Ignore storage failures
    }
  }, [displayMode]);

  const favoriteSet = useMemo(() => new Set(favoriteQuestionIds), [favoriteQuestionIds]);
  const favoriteInQuizIds = useMemo(
    () => questions.filter((q) => favoriteSet.has(q.id)).map((q) => q.id),
    [questions, favoriteSet],
  );

  const activeQuestions = useMemo(() => {
    if (!subsetIds) return questions;
    const set = new Set(subsetIds);
    return questions.filter((q) => set.has(q.id));
  }, [questions, subsetIds]);

  const safeFocusIdx = Math.min(focusIdx, Math.max(activeQuestions.length - 1, 0));
  const currentFocusQuestion = activeQuestions[safeFocusIdx];

  const answeredCount = activeQuestions.filter((q) => answers[q.id] !== undefined).length;
  const allAnswered = activeQuestions.length > 0 && answeredCount === activeQuestions.length;
  const showResults = examMode ? examSubmitted : allAnswered;

  const correctCount = activeQuestions.filter((q) => answers[q.id] === q.reponse_index).length;
  const wrongIds = activeQuestions
    .filter((q) => answers[q.id] !== undefined && answers[q.id] !== q.reponse_index)
    .map((q) => q.id);

  const handleSelectOption = useCallback(
    (questionId: string, optionIdx: number) => {
      setAnswers((prev) => {
        if (examMode) {
          if (examSubmitted) return prev;
          return { ...prev, [questionId]: optionIdx };
        }
        if (prev[questionId] !== undefined) return prev;
        const nextAnswers = { ...prev, [questionId]: optionIdx };

        if (!subsetIds && activeQuestions.every((q) => nextAnswers[q.id] !== undefined) && !recordedRun) {
          const finalScore = activeQuestions.filter((q) => nextAnswers[q.id] === q.reponse_index).length;
          onComplete(finalScore, activeQuestions.length);
          setRecordedRun(true);
        }
        return nextAnswers;
      });
    },
    [examMode, examSubmitted, subsetIds, activeQuestions, recordedRun, onComplete],
  );

  const handleSubmitExam = () => {
    setExamSubmitted(true);
    if (!subsetIds && !recordedRun) {
      const finalScore = activeQuestions.filter((q) => answers[q.id] === q.reponse_index).length;
      onComplete(finalScore, activeQuestions.length);
      setRecordedRun(true);
    }
  };

  // Keyboard shortcuts (A/B/C/D or 1-4, Enter / ArrowRight for next) in Focus mode
  useEffect(() => {
    if (displayMode !== 'focus' || !currentFocusQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (document.querySelector('[role="dialog"]')) return;

      const key = e.key.toLowerCase();
      const optionIdx =
        key === 'a' || key === '1'
          ? 0
          : key === 'b' || key === '2'
            ? 1
            : key === 'c' || key === '3'
              ? 2
              : key === 'd' || key === '4'
                ? 3
                : -1;

      if (optionIdx >= 0 && optionIdx < currentFocusQuestion.options.length) {
        if (examMode ? !examSubmitted : answers[currentFocusQuestion.id] === undefined) {
          e.preventDefault();
          handleSelectOption(currentFocusQuestion.id, optionIdx);
        }
        return;
      }

      if (
        (e.key === 'Enter' || e.key === 'ArrowRight') &&
        answers[currentFocusQuestion.id] !== undefined &&
        safeFocusIdx < activeQuestions.length - 1
      ) {
        e.preventDefault();
        setFocusIdx((i) => Math.min(i + 1, activeQuestions.length - 1));
      } else if (e.key === 'ArrowLeft' && safeFocusIdx > 0) {
        e.preventDefault();
        setFocusIdx((i) => Math.max(i - 1, 0));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [displayMode, currentFocusQuestion, answers, safeFocusIdx, activeQuestions.length, handleSelectOption]);

  const handleRestartAll = () => {
    setSubsetIds(null);
    setAnswers({});
    setExamSubmitted(false);
    setRecordedRun(false);
    setFocusIdx(0);
  };

  const handleRestartErrors = () => {
    if (wrongIds.length === 0) return;
    setSubsetIds(wrongIds);
    setAnswers({});
    setExamSubmitted(false);
    setRecordedRun(false);
    setFocusIdx(0);
  };

  const handlePracticeFavorites = () => {
    if (favoriteInQuizIds.length === 0) return;
    setSubsetIds(favoriteInQuizIds);
    setAnswers({});
    setExamSubmitted(false);
    setRecordedRun(false);
    setFocusIdx(0);
  };

  const pct = activeQuestions.length > 0 ? Math.round((correctCount / activeQuestions.length) * 100) : 0;
  const grade20 = activeQuestions.length > 0 ? ((correctCount / activeQuestions.length) * 20).toFixed(1) : '0.0';

  const renderQuestionCard = (q: QcmQuestion, qIdx: number) => {
    const chosen = answers[q.id];
    const isAnswered = chosen !== undefined;
    const revealCorrection = examMode ? examSubmitted : isAnswered;
    const isLocked = examMode ? examSubmitted : isAnswered;
    const isCorrect = chosen === q.reponse_index;

    return (
      <div
        key={q.id}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-3 flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {qIdx + 1}
            </span>
            <div className="text-sm font-semibold leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
              <InlineMarkdown content={q.question} />
            </div>
          </div>
          {onToggleFavoriteQuestion ? (
            <button
              type="button"
              onClick={() => onToggleFavoriteQuestion(q.id)}
              aria-label={
                favoriteSet.has(q.id)
                  ? 'Retirer cette question des favoris'
                  : 'Épingler cette question en favori'
              }
              title={favoriteSet.has(q.id) ? 'Retirer des favoris' : 'Épingler cette question'}
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                favoriteSet.has(q.id)
                  ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-800 dark:bg-amber-950/60'
                  : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-amber-500 dark:border-slate-700 dark:bg-slate-800'
              }`}
            >
              <Star className={`h-4 w-4 ${favoriteSet.has(q.id) ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="space-y-2 pl-0 sm:pl-8">
          {q.options.map((opt, optIdx) => {
            const isThisChosen = chosen === optIdx;
            const isThisRight = q.reponse_index === optIdx;

            let btnStyle =
              'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-indigo-700';
            if (revealCorrection) {
              if (isThisRight) {
                btnStyle =
                  'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-100';
              } else if (isThisChosen) {
                btnStyle =
                  'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-100';
              } else {
                btnStyle =
                  'border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-900';
              }
            } else if (isThisChosen) {
              btnStyle =
                'border-indigo-500 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500/30 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-100';
            }

            return (
              <button
                key={optIdx}
                type="button"
                disabled={isLocked}
                onClick={() => handleSelectOption(q.id, optIdx)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${btnStyle}`}
              >
                <span className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-bold opacity-70">
                    {String.fromCharCode(65 + optIdx)}.
                  </span>
                  <InlineMarkdown content={opt} />
                </span>
                {revealCorrection && isThisRight ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : null}
                {revealCorrection && isThisChosen && !isThisRight ? (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>

        {revealCorrection ? (
          <div
            className={`mt-4 rounded-xl border p-3.5 text-xs leading-relaxed sm:ml-8 sm:text-sm ${
              isCorrect
                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100'
                : 'border-rose-200 bg-rose-50/60 text-rose-950 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-100'
            }`}
          >
            <p className="mb-1 font-bold">{isCorrect ? 'Bonne réponse !' : 'Explication du corrigé :'}</p>
            <InlineMarkdown content={q.explication} />
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div key={ficheId} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-0.5 text-sm">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {subsetIds
              ? `Mode rattrapage : ${activeQuestions.length} erreur(s) à corriger`
              : `Entraînement partiel : ${questions.length} questions`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Progression : {answeredCount} / {activeQuestions.length}
            {examMode && !examSubmitted ? ' · Mode Examen (corrigé masqué)' : ` · Score actuel : ${correctCount}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setExamMode((m) => !m);
              setExamSubmitted(false);
              setAnswers({});
              setRecordedRun(false);
              setFocusIdx(0);
            }}
            aria-pressed={examMode}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              examMode
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {examMode ? 'Mode Examen ✓' : 'Corrigé à la fin'}
          </button>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setDisplayMode('focus')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                displayMode === 'focus'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Focus className="h-3.5 w-3.5" aria-hidden="true" />
              1 par 1
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('list')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                displayMode === 'list'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              Tout voir
            </button>
          </div>

          {bestScore ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              Record : {bestScore.bestScore}/{bestScore.total}
            </span>
          ) : null}
          {onToggleFavoriteQuestion && favoriteInQuizIds.length > 0 ? (
            <button
              type="button"
              onClick={handlePracticeFavorites}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Favoris ({favoriteInQuizIds.length})
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleRestartAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Recommencer
          </button>
        </div>
      </div>

      {/* Barre d'avancement du QCM */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
          style={{
            width: `${activeQuestions.length > 0 ? Math.round((answeredCount / activeQuestions.length) * 100) : 0}%`,
          }}
        />
      </div>

      {displayMode === 'focus' && currentFocusQuestion ? (
        <div className="space-y-4">
          {renderQuestionCard(currentFocusQuestion, safeFocusIdx)}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFocusIdx((i) => Math.max(i - 1, 0))}
              disabled={safeFocusIdx === 0}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Précédente
            </button>

            <span className="hidden sm:inline text-[11px] text-slate-400">
              Touches A / B / C / D pour répondre · Entrée pour avancer
            </span>

            {safeFocusIdx < activeQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setFocusIdx((i) => Math.min(i + 1, activeQuestions.length - 1))}
                className={`inline-flex min-h-11 items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  answers[currentFocusQuestion.id] !== undefined
                    ? 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                Question suivante
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Dernière question ({safeFocusIdx + 1}/{activeQuestions.length})
              </span>
            )}
          </div>
        </div>
      ) : (
        <ol className="space-y-5">
          {activeQuestions.map((q, qIdx) => (
            <li key={q.id}>{renderQuestionCard(q, qIdx)}</li>
          ))}
        </ol>
      )}

      {examMode && !examSubmitted && answeredCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 dark:border-indigo-900/60 dark:bg-indigo-950/40">
          <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            {allAnswered
              ? 'Toutes les questions ont une réponse ! Prêt à corriger ?'
              : `${answeredCount} / ${activeQuestions.length} question(s) complétée(s).`}
          </span>
          <button
            type="button"
            onClick={handleSubmitExam}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
          >
            Terminer et corriger le QCM
          </button>
        </div>
      ) : null}

      {showResults ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-violet-50/50 p-5 shadow-xs sm:flex-row sm:items-center dark:border-indigo-900 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900">
          <div className="flex items-center gap-4">
            <ProgressRing
              percent={pct}
              size={72}
              strokeWidth={7}
              colorHex={pct >= 75 ? '#059669' : pct >= 50 ? '#4f46e5' : '#d97706'}
              sublabel={`${grade20}/20`}
            />
            <div>
              <p className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                Score final : {correctCount} / {activeQuestions.length} ({pct} %)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {wrongIds.length === 0
                  ? 'Sans faute ! Tu maîtrises les notions évaluées sur ce chapitre.'
                  : `${wrongIds.length} question(s) à consolider avant le partiel.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {wrongIds.length > 0 ? (
              <button
                type="button"
                onClick={handleRestartErrors}
                className="min-h-10 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
              >
                Revoir mes erreurs ({wrongIds.length})
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleRestartAll}
              className="min-h-10 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Refaire tout le QCM
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
