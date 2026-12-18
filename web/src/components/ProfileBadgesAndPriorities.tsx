import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  GraduationCap,
  Highlighter,
  Layers,
  Lock,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import type {
  ContentIndex,
  Fiche,
  FicheStatutRevision,
  UserPreferences,
  UserProgress,
} from '../types';
import { getMatiereColors } from '../lib/palette';
import { getTodayLocalIso } from '../lib/storage';

interface StreakStatsLike {
  currentStreak: number;
  longestStreak: number;
  totalStudyDays: number;
}

interface ProfileBadgesAndPrioritiesProps {
  index: ContentIndex;
  progress: UserProgress;
  getFicheStatus: (ficheId: string) => FicheStatutRevision;
  totalWrittenNotes: number;
  totalHighlights: number;
  streakStats: StreakStatsLike;
  onUpdatePreferences?: (patch: Partial<UserPreferences>) => void;
}

interface PriorityItem {
  fiche: Fiche;
  reason: string;
  urgency: number;
}

interface BadgeDef {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  progressLabel: string;
  progressPct: number;
  Icon: typeof Award;
  accentCls: string;
}

const DAILY_GOAL_OPTIONS = [5, 10, 20, 30] as const;

function daysUntil(isoDay?: string): number | null {
  if (!isoDay || !/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) return null;
  const [y, m, d] = isoDay.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function ProfileBadgesAndPriorities({
  index,
  progress,
  getFicheStatus,
  totalWrittenNotes,
  totalHighlights,
  streakStats,
  onUpdatePreferences,
}: ProfileBadgesAndPrioritiesProps) {
  const matiereBySlug = useMemo(
    () => new Map(index.matieres.map((m) => [m.slug, m])),
    [index.matieres],
  );

  const dailyGoal = progress.preferences?.dailyGoal ?? 10;

  // Compute today's study actions (QCM attempts today + study date check + baseline indicator)
  const todayActions = useMemo(() => {
    const todayIso = getTodayLocalIso();
    let count = 0;

    if ((progress.studyDates ?? []).includes(todayIso)) {
      count += 1;
    }

    for (const entry of progress.qcmHistory ?? []) {
      if (getTodayLocalIso(new Date(entry.date)) === todayIso) {
        count += 5; // 1 QCM terminé = effort significatif (équivalent 5 actions)
      }
    }

    // Fallback when user has mastered cards or updated QCM today without history
    if (count === 1) {
      for (const sc of Object.values(progress.qcmScores)) {
        if (sc.updatedAt && getTodayLocalIso(new Date(sc.updatedAt)) === todayIso) {
          count += 4;
        }
      }
    }

    return count;
  }, [progress.studyDates, progress.qcmHistory, progress.qcmScores]);

  const dailyPct = Math.min(100, Math.round((todayActions / dailyGoal) * 100));

  // Top 3 priority fiches
  const priorities = useMemo<PriorityItem[]>(() => {
    const targetGrade = progress.profile?.targetGrade ?? 14;
    const list: PriorityItem[] = [];

    for (const fiche of index.fiches) {
      if (fiche.statut !== 'publie') continue;
      const status = getFicheStatus(fiche.id);
      const qcm = progress.qcmScores[fiche.id];
      const qcm20 = qcm && qcm.total > 0 ? (qcm.bestScore / qcm.total) * 20 : null;
      const aRevoirCount = fiche.flashcards.filter(
        (c) => progress.flashcardStatus[c.id] === 'a_revoir',
      ).length;
      const examDays = daysUntil(progress.examDatesByMatiere?.[fiche.matiere]);

      let urgency = 0;
      const reasons: string[] = [];

      if (examDays !== null && examDays >= 0 && examDays <= 21) {
        urgency += 45 - examDays;
        reasons.push(examDays === 0 ? 'Partiel aujourd’hui' : `Partiel dans ${examDays} j`);
      }

      if (qcm20 !== null && qcm20 < targetGrade) {
        urgency += Math.round((targetGrade - qcm20) * 4) + 15;
        reasons.push(`QCM à ${qcm20.toFixed(1)}/20`);
      }

      if (aRevoirCount > 0) {
        urgency += Math.min(30, aRevoirCount * 4);
        reasons.push(`${aRevoirCount} flashcard${aRevoirCount > 1 ? 's' : ''} à revoir`);
      }

      if (status === 'a_voir') {
        urgency += 18;
        reasons.push('Pas encore commencée');
      } else if (status === 'en_cours') {
        urgency += 10;
        reasons.push('Révision en cours');
      }

      if (urgency > 0 && reasons.length > 0) {
        list.push({
          fiche,
          reason: reasons.slice(0, 2).join(' · '),
          urgency,
        });
      }
    }

    return list.sort((a, b) => b.urgency - a.urgency).slice(0, 3);
  }, [
    index.fiches,
    getFicheStatus,
    progress.qcmScores,
    progress.flashcardStatus,
    progress.examDatesByMatiere,
    progress.profile?.targetGrade,
  ]);

  // Badges & Milestones
  const badges = useMemo<BadgeDef[]>(() => {
    let maitrisees = 0;
    let bestQcm20 = 0;
    let masteredCards = 0;
    let completedMatieres = 0;

    for (const fiche of index.fiches) {
      if (getFicheStatus(fiche.id) === 'maitrisee') maitrisees += 1;
      const sc = progress.qcmScores[fiche.id];
      if (sc && sc.total > 0) {
        bestQcm20 = Math.max(bestQcm20, (sc.bestScore / sc.total) * 20);
      }
      for (const card of fiche.flashcards) {
        if (progress.flashcardStatus[card.id] === 'maitrise') {
          masteredCards += 1;
        }
      }
    }

    for (const mat of index.matieres) {
      const matFiches = index.fiches.filter((f) => f.matiere === mat.slug && f.statut === 'publie');
      if (matFiches.length > 0 && matFiches.every((f) => getFicheStatus(f.id) === 'maitrisee')) {
        completedMatieres += 1;
      }
    }

    const bestStreak = Math.max(streakStats.currentStreak, streakStats.longestStreak);
    const totalAnnotations = totalHighlights + totalWrittenNotes;

    const makePct = (val: number, goal: number) => Math.min(100, Math.round((val / goal) * 100));

    return [
      {
        id: 'first-fiche',
        title: 'Premier pas',
        desc: 'Maîtriser 1 fiche de cours',
        unlocked: maitrisees >= 1,
        progressLabel: `${Math.min(maitrisees, 1)} / 1`,
        progressPct: makePct(maitrisees, 1),
        Icon: Sparkles,
        accentCls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
      },
      {
        id: 'streak-3',
        title: 'Régularité',
        desc: 'Série de 3 jours consécutifs',
        unlocked: bestStreak >= 3,
        progressLabel: `${Math.min(bestStreak, 3)} / 3 j`,
        progressPct: makePct(bestStreak, 3),
        Icon: Flame,
        accentCls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
      },
      {
        id: 'streak-7',
        title: 'Endurance',
        desc: 'Série de 7 jours consécutifs',
        unlocked: bestStreak >= 7,
        progressLabel: `${Math.min(bestStreak, 7)} / 7 j`,
        progressPct: makePct(bestStreak, 7),
        Icon: Trophy,
        accentCls: 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
      },
      {
        id: 'qcm-14',
        title: 'Mention Bien',
        desc: 'Atteindre ≥ 14/20 à un QCM',
        unlocked: bestQcm20 >= 14,
        progressLabel: `${bestQcm20.toFixed(1)} / 14`,
        progressPct: makePct(bestQcm20, 14),
        Icon: Award,
        accentCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
      },
      {
        id: 'qcm-16',
        title: 'Major de promo',
        desc: 'Atteindre ≥ 16/20 à un QCM',
        unlocked: bestQcm20 >= 16,
        progressLabel: `${bestQcm20.toFixed(1)} / 16`,
        progressPct: makePct(bestQcm20, 16),
        Icon: GraduationCap,
        accentCls: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
      },
      {
        id: 'cards-25',
        title: 'Mémoire active',
        desc: 'Maîtriser 25 flashcards',
        unlocked: masteredCards >= 25,
        progressLabel: `${Math.min(masteredCards, 25)} / 25`,
        progressPct: makePct(masteredCards, 25),
        Icon: Layers,
        accentCls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
      },
      {
        id: 'notes-5',
        title: 'Esprit de synthèse',
        desc: '5 notes ou surlignages',
        unlocked: totalAnnotations >= 5,
        progressLabel: `${Math.min(totalAnnotations, 5)} / 5`,
        progressPct: makePct(totalAnnotations, 5),
        Icon: Highlighter,
        accentCls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
      },
      {
        id: 'matiere-done',
        title: 'Matière validée',
        desc: 'Maîtriser toutes les fiches d’une matière',
        unlocked: completedMatieres >= 1,
        progressLabel: `${Math.min(completedMatieres, 1)} / 1`,
        progressPct: makePct(completedMatieres, 1),
        Icon: CheckCircle2,
        accentCls: 'bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300',
      },
    ];
  }, [
    index.fiches,
    index.matieres,
    getFicheStatus,
    progress.qcmScores,
    progress.flashcardStatus,
    streakStats.currentStreak,
    streakStats.longestStreak,
    totalHighlights,
    totalWrittenNotes,
  ]);

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-5">
      {/* Row 1 : Objectif quotidien + Priorités */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* Objectif quotidien */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <Target className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                Objectif du jour
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {todayActions >= dailyGoal
                  ? 'Bravo, objectif quotidien atteint !'
                  : `Encore ${dailyGoal - todayActions} point${dailyGoal - todayActions > 1 ? 's' : ''} d’effort aujourd’hui`}
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-extrabold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              {dailyPct}%
            </span>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  dailyPct >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${dailyPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span>{todayActions} / {dailyGoal} pts</span>
              <span>1 QCM = 5 pts · Session = 1 pt</span>
            </div>
          </div>

          {onUpdatePreferences ? (
            <div className="mt-4">
              <p className="mb-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Régler mon objectif
              </p>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {DAILY_GOAL_OPTIONS.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => onUpdatePreferences({ dailyGoal: goal })}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      dailyGoal === goal
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* Priorités de révision */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                <AlertCircle className="h-4.5 w-4.5 text-amber-500" aria-hidden="true" />
                À réviser en priorité
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Sélection automatique selon tes partiels, scores QCM et flashcards à revoir
              </p>
            </div>
          </div>

          {priorities.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <p className="font-semibold">
                Tout est à jour ! Toutes tes fiches publiées sont maîtrisées et au-dessus de ton objectif.
              </p>
            </div>
          ) : (
            <div className="mt-3.5 space-y-2.5">
              {priorities.map(({ fiche, reason }, idx) => {
                const mat = matiereBySlug.get(fiche.matiere);
                const colors = getMatiereColors(mat?.couleur ?? 'indigo');
                return (
                  <Link
                    key={fiche.id}
                    to={`/matiere/${fiche.matiere}/${fiche.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-indigo-700"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-extrabold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${colors.badge}`}>
                            {mat?.nomCourt ?? fiche.matiere}
                          </span>
                          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                            {reason}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                          {fiche.titre}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Row 2 : Badges & Paliers */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Trophy className="h-4.5 w-4.5 text-amber-500" aria-hidden="true" />
              Badges &amp; Paliers L3 MDO
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {unlockedCount} / {badges.length} débloqué{unlockedCount > 1 ? 's' : ''}
            </p>
          </div>
          <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-500 transition-all"
              style={{ width: `${Math.round((unlockedCount / badges.length) * 100)}%` }}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {badges.map((badge) => {
            const Icon = badge.Icon;
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-3.5 transition ${
                  badge.unlocked
                    ? 'border-amber-200 bg-gradient-to-br from-amber-50/50 via-white to-white dark:border-amber-900/50 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900'
                    : 'border-slate-200 bg-slate-50/60 opacity-80 dark:border-slate-800 dark:bg-slate-950/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      badge.unlocked
                        ? badge.accentCls
                        : 'bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? (
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    ) : (
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      badge.unlocked
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {badge.unlocked ? 'Obtenu' : badge.progressLabel}
                  </span>
                </div>
                <p className="mt-2.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                  {badge.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {badge.desc}
                </p>
                {!badge.unlocked ? (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${badge.progressPct}%` }}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
