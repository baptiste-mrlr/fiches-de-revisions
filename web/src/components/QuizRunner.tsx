import { useMemo, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { QcmBestScore, QcmQuestion } from '../types';
import { InlineMarkdown } from './RichMarkdown';

interface QuizRunnerProps {
  ficheId: string;
  questions: QcmQuestion[];
  bestScore?: QcmBestScore;
  onComplete: (score: number, total: number) => void;
}

export function QuizRunner({ ficheId, questions, bestScore, onComplete }: QuizRunnerProps) {
  const [subsetIds, setSubsetIds] = useState<string[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [recordedRun, setRecordedRun] = useState(false);

  const activeQuestions = useMemo(() => {
    if (!subsetIds) return questions;
    const set = new Set(subsetIds);
    return questions.filter((q) => set.has(q.id));
  }, [questions, subsetIds]);

  const answeredCount = activeQuestions.filter((q) => answers[q.id] !== undefined).length;
  const allAnswered = activeQuestions.length > 0 && answeredCount === activeQuestions.length;

  const correctCount = activeQuestions.filter((q) => answers[q.id] === q.reponse_index).length;
  const wrongIds = activeQuestions
    .filter((q) => answers[q.id] !== undefined && answers[q.id] !== q.reponse_index)
    .map((q) => q.id);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (answers[questionId] !== undefined) return;
    const nextAnswers = { ...answers, [questionId]: optionIdx };
    setAnswers(nextAnswers);

    if (!subsetIds && activeQuestions.every((q) => nextAnswers[q.id] !== undefined) && !recordedRun) {
      const finalScore = activeQuestions.filter((q) => nextAnswers[q.id] === q.reponse_index).length;
      onComplete(finalScore, activeQuestions.length);
      setRecordedRun(true);
    }
  };

  const handleRestartAll = () => {
    setSubsetIds(null);
    setAnswers({});
    setRecordedRun(false);
  };

  const handleRestartErrors = () => {
    if (wrongIds.length === 0) return;
    setSubsetIds(wrongIds);
    setAnswers({});
    setRecordedRun(false);
  };

  return (
    <div key={ficheId} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-0.5 text-sm">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {subsetIds
              ? `Mode rattrapage : ${activeQuestions.length} erreur(s) à corriger`
              : `Entraînement partiel : ${questions.length} questions`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Progression : {answeredCount} / {activeQuestions.length} répondue(s) · Score actuel : {correctCount}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bestScore ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              Meilleur score : {bestScore.bestScore}/{bestScore.total}
            </span>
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

      <ol className="space-y-5">
        {activeQuestions.map((q, qIdx) => {
          const chosen = answers[q.id];
          const isAnswered = chosen !== undefined;
          const isCorrect = chosen === q.reponse_index;

          return (
            <li
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3 flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {qIdx + 1}
                </span>
                <div className="text-sm font-semibold leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
                  <InlineMarkdown content={q.question} />
                </div>
              </div>

              <div className="space-y-2 pl-0 sm:pl-8">
                {q.options.map((opt, optIdx) => {
                  const isThisChosen = chosen === optIdx;
                  const isThisRight = q.reponse_index === optIdx;

                  let btnStyle =
                    'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-indigo-700';
                  if (isAnswered) {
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
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${btnStyle}`}
                    >
                      <span className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold opacity-70">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <InlineMarkdown content={opt} />
                      </span>
                      {isAnswered && isThisRight ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : null}
                      {isAnswered && isThisChosen && !isThisRight ? (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {isAnswered ? (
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
            </li>
          );
        })}
      </ol>

      {allAnswered ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900 dark:bg-indigo-950/40">
          <div>
            <p className="text-base font-bold text-indigo-950 dark:text-indigo-100">
              Score final : {correctCount} / {activeQuestions.length} (
              {Math.round((correctCount / activeQuestions.length) * 100)} %)
            </p>
            <p className="text-xs text-indigo-800 dark:text-indigo-300">
              {wrongIds.length === 0
                ? 'Sans faute ! Vous maîtrisez les notions évaluées sur ce chapitre.'
                : `${wrongIds.length} question(s) à consolider.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {wrongIds.length > 0 ? (
              <button
                type="button"
                onClick={handleRestartErrors}
                className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
              >
                Recommencer uniquement les erreurs ({wrongIds.length})
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleRestartAll}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Refaire tout le QCM
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
