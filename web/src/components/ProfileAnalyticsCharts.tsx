import { useMemo, useState } from 'react';
import { Activity, TrendingUp } from 'lucide-react';
import type { ContentIndex, UserProgress } from '../types';
import { getTodayLocalIso } from '../lib/storage';

interface ProfileAnalyticsChartsProps {
  index: ContentIndex;
  progress: UserProgress;
}

interface HeatmapCell {
  iso: string;
  label: string;
  count: number;
  level: 0 | 1 | 2 | 3;
  isToday: boolean;
  isFuture: boolean;
}

interface ScorePoint {
  key: string;
  ficheId: string;
  ficheTitre: string;
  matiereSlug: string;
  matiereNom: string;
  score: number;
  total: number;
  pct: number;
  date: string;
  dateLabel: string;
}

const MONTH_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

const WEEKDAY_LABELS = ['Lun', '', 'Mer', '', 'Ven', '', 'Dim'];

function formatShortDate(isoOrDay: string): string {
  const ts = Date.parse(isoOrDay);
  if (!Number.isFinite(ts)) return isoOrDay.slice(0, 10);
  const d = new Date(ts);
  return `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

export function ProfileAnalyticsCharts({ index, progress }: ProfileAnalyticsChartsProps) {
  const [selectedMatiere, setSelectedMatiere] = useState<string>('all');
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const [activePointIdx, setActivePointIdx] = useState<number | null>(null);

  const ficheById = useMemo(
    () => new Map(index.fiches.map((f) => [f.id, f])),
    [index.fiches],
  );
  const matiereBySlug = useMemo(
    () => new Map(index.matieres.map((m) => [m.slug, m])),
    [index.matieres],
  );

  // Build 16-week activity heatmap (Monday-aligned columns)
  const heatmapData = useMemo(() => {
    const counts = new Map<string, number>();

    for (const day of progress.studyDates ?? []) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) {
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    }

    for (const entry of progress.qcmHistory ?? []) {
      const day = getTodayLocalIso(new Date(entry.date));
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) {
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    }

    for (const sc of Object.values(progress.qcmScores)) {
      if (sc.updatedAt) {
        const day = getTodayLocalIso(new Date(sc.updatedAt));
        if (/^\d{4}-\d{2}-\d{2}$/.test(day) && !counts.has(day)) {
          counts.set(day, 1);
        }
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = getTodayLocalIso(today);

    // JS getDay(): 0=Sun..6=Sat -> convert to Monday=0..Sunday=6
    const jsDay = today.getDay();
    const mondayOffset = (jsDay + 6) % 7;
    const endSunday = new Date(today);
    endSunday.setDate(today.getDate() + (6 - mondayOffset));

    const weeksCount = 16;
    const startMonday = new Date(endSunday);
    startMonday.setDate(endSunday.getDate() - (weeksCount * 7 - 1));

    const weeks: HeatmapCell[][] = [];
    const monthLabels: Array<{ weekIndex: number; label: string }> = [];
    let lastMonth = -1;
    let activeDaysInWindow = 0;

    for (let w = 0; w < weeksCount; w += 1) {
      const col: HeatmapCell[] = [];
      for (let d = 0; d < 7; d += 1) {
        const date = new Date(startMonday);
        date.setDate(startMonday.getDate() + w * 7 + d);
        const iso = getTodayLocalIso(date);
        const isFuture = date > today;
        const count = isFuture ? 0 : (counts.get(iso) ?? 0);
        if (count > 0) activeDaysInWindow += 1;

        const level: 0 | 1 | 2 | 3 =
          count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : 3;

        if (d === 0 && date.getMonth() !== lastMonth && !isFuture) {
          lastMonth = date.getMonth();
          monthLabels.push({ weekIndex: w, label: MONTH_SHORT[lastMonth] });
        }

        col.push({
          iso,
          label: `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`,
          count,
          level,
          isToday: iso === todayIso,
          isFuture,
        });
      }
      weeks.push(col);
    }

    // Prevent horizontal label collision when two month transitions are fewer than 3 columns apart
    const spacedMonthLabels: Array<{ weekIndex: number; label: string }> = [];
    for (let i = 0; i < monthLabels.length; i += 1) {
      const curr = monthLabels[i];
      const next = monthLabels[i + 1];
      if (i === 0 && next && next.weekIndex - curr.weekIndex < 3) {
        continue;
      }
      const prev = spacedMonthLabels[spacedMonthLabels.length - 1];
      if (prev && curr.weekIndex - prev.weekIndex < 3) {
        continue;
      }
      spacedMonthLabels.push(curr);
    }

    return { weeks, monthLabels: spacedMonthLabels, activeDaysInWindow };
  }, [progress.studyDates, progress.qcmHistory, progress.qcmScores]);

  // Build QCM score history series (with fallback to best scores for existing users)
  const scorePoints = useMemo<ScorePoint[]>(() => {
    const rawHistory = progress.qcmHistory ?? [];
    let points: ScorePoint[] = [];

    if (rawHistory.length > 0) {
      points = rawHistory
        .filter((e) => e.total > 0)
        .map((e, idx) => {
          const fiche = ficheById.get(e.ficheId);
          const mSlug = e.matiere ?? fiche?.matiere ?? '';
          const mat = matiereBySlug.get(mSlug);
          return {
            key: `${e.ficheId}-${e.date}-${idx}`,
            ficheId: e.ficheId,
            ficheTitre: fiche?.titre ?? e.ficheId,
            matiereSlug: mSlug,
            matiereNom: mat?.nomCourt ?? mSlug,
            score: e.score,
            total: e.total,
            pct: Math.round((e.score / e.total) * 100),
            date: e.date,
            dateLabel: formatShortDate(e.date),
          };
        });
    } else {
      points = Object.entries(progress.qcmScores)
        .filter(([, sc]) => sc.total > 0)
        .map(([ficheId, sc]) => {
          const fiche = ficheById.get(ficheId);
          const mSlug = fiche?.matiere ?? '';
          const mat = matiereBySlug.get(mSlug);
          return {
            key: `${ficheId}-${sc.updatedAt}`,
            ficheId,
            ficheTitre: fiche?.titre ?? ficheId,
            matiereSlug: mSlug,
            matiereNom: mat?.nomCourt ?? mSlug,
            score: sc.bestScore,
            total: sc.total,
            pct: Math.round((sc.bestScore / sc.total) * 100),
            date: sc.updatedAt,
            dateLabel: formatShortDate(sc.updatedAt),
          };
        });
    }

    const filtered =
      selectedMatiere === 'all'
        ? points
        : points.filter((p) => p.matiereSlug === selectedMatiere);

    return filtered
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-20);
  }, [progress.qcmHistory, progress.qcmScores, ficheById, matiereBySlug, selectedMatiere]);

  const targetGradePct = useMemo(() => {
    const target = progress.profile?.targetGrade;
    if (typeof target !== 'number' || !Number.isFinite(target)) return null;
    return Math.round((target / 20) * 100);
  }, [progress.profile?.targetGrade]);

  const availableMatieres = useMemo(() => {
    const slugs = new Set<string>();
    for (const e of progress.qcmHistory ?? []) {
      const s = e.matiere ?? ficheById.get(e.ficheId)?.matiere;
      if (s) slugs.add(s);
    }
    for (const ficheId of Object.keys(progress.qcmScores)) {
      const s = ficheById.get(ficheId)?.matiere;
      if (s) slugs.add(s);
    }
    return index.matieres.filter((m) => slugs.has(m.slug));
  }, [index.matieres, progress.qcmHistory, progress.qcmScores, ficheById]);

  // SVG chart geometry
  const W = 560;
  const H = 190;
  const PAD = { top: 18, right: 16, bottom: 28, left: 36 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const coords = scorePoints.map((pt, i) => {
    const x =
      scorePoints.length === 1
        ? PAD.left + plotW / 2
        : PAD.left + (i / (scorePoints.length - 1)) * plotW;
    const y = PAD.top + plotH - (Math.max(0, Math.min(100, pt.pct)) / 100) * plotH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(PAD.top + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(PAD.top + plotH).toFixed(1)} Z`
      : '';

  const activePoint =
    activePointIdx !== null && coords[activePointIdx]
      ? coords[activePointIdx].pt
      : scorePoints[scorePoints.length - 1] ?? null;

  const avgScore =
    scorePoints.length > 0
      ? Math.round(scorePoints.reduce((acc, p) => acc + p.pct, 0) / scorePoints.length)
      : null;

  const levelClasses: Record<0 | 1 | 2 | 3, string> = {
    0: 'bg-slate-100 dark:bg-slate-800',
    1: 'bg-indigo-200 dark:bg-indigo-900/70',
    2: 'bg-indigo-400 dark:bg-indigo-600',
    3: 'bg-indigo-600 dark:bg-indigo-400',
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {/* Heatmap d'activité */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Activity className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              Activité (16 dernières semaines)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {heatmapData.activeDaysInWindow} jour
              {heatmapData.activeDaysInWindow > 1 ? 's' : ''} actif
              {heatmapData.activeDaysInWindow > 1 ? 's' : ''} sur les 4 derniers mois
            </p>
          </div>
          <div className="flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
            <span>Moins</span>
            {([0, 1, 2, 3] as const).map((lvl) => (
              <span
                key={lvl}
                className={`h-3 w-3 rounded-[3px] ${levelClasses[lvl]}`}
                aria-hidden="true"
              />
            ))}
            <span>Plus</span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="inline-flex min-w-max gap-1.5">
            {/* Day labels column with spacer matching month label height */}
            <div className="flex flex-col gap-1 text-[10px] font-medium text-slate-400">
              <span className="h-4" aria-hidden="true" />
              {WEEKDAY_LABELS.map((lbl, idx) => (
                <span key={idx} className="h-4 leading-4">
                  {lbl}
                </span>
              ))}
            </div>
            {/* Week columns with aligned month label directly on top */}
            <div className="flex gap-1">
              {heatmapData.weeks.map((week, wIdx) => {
                const labelObj = heatmapData.monthLabels.find((m) => m.weekIndex === wIdx);
                return (
                  <div key={wIdx} className="flex flex-col gap-1">
                    <span className="h-4 w-4 overflow-visible text-[10px] leading-4 font-semibold whitespace-nowrap text-slate-400">
                      {labelObj?.label ?? ''}
                    </span>
                    {week.map((cell) => (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={cell.isFuture}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onFocus={() => setHoveredCell(cell)}
                        onClick={() => setHoveredCell(cell)}
                        aria-label={`${cell.label} : ${cell.count} activité(s)`}
                        className={`h-4 w-4 rounded-[4px] transition ${
                          cell.isFuture
                            ? 'bg-transparent cursor-default'
                            : `${levelClasses[cell.level]} hover:ring-2 hover:ring-indigo-400`
                        } ${cell.isToday ? 'ring-2 ring-slate-900 dark:ring-white' : ''}`}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-3 flex min-h-7 items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
          {hoveredCell && !hoveredCell.isFuture ? (
            <>
              <span className="font-semibold">{hoveredCell.label}</span>
              <span>
                {hoveredCell.count === 0
                  ? 'Aucune session enregistrée'
                  : `${hoveredCell.count} action${hoveredCell.count > 1 ? 's' : ''} de révision`}
              </span>
            </>
          ) : (
            <span className="text-slate-400">
              Survole ou touche une case pour afficher le détail du jour.
            </span>
          )}
        </div>
      </section>

      {/* Courbe d'évolution des scores QCM */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <TrendingUp className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Évolution des scores QCM
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {avgScore !== null
                ? `Moyenne affichée : ${avgScore}% (${scorePoints.length} tentative${scorePoints.length > 1 ? 's' : ''})`
                : 'Lance un QCM pour suivre ta courbe de progression'}
            </p>
          </div>
          {availableMatieres.length > 1 ? (
            <select
              value={selectedMatiere}
              onChange={(e) => {
                setSelectedMatiere(e.target.value);
                setActivePointIdx(null);
              }}
              aria-label="Filtrer la courbe par matière"
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">Toutes matières</option>
              {availableMatieres.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.nomCourt}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {scorePoints.length < 2 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center dark:border-slate-700 dark:bg-slate-800/40">
            <TrendingUp className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
            <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {scorePoints.length === 1
                ? `Premier score enregistré : ${scorePoints[0].pct}% (${scorePoints[0].score}/${scorePoints[0].total})`
                : 'Pas encore de courbe disponible'}
            </p>
            <p className="mt-1 max-w-xs text-[11px] text-slate-500 dark:text-slate-400">
              Termine au moins 2 sessions de QCM pour visualiser ta progression dans le temps.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-3 w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-auto w-full min-w-[300px]"
                role="img"
                aria-label="Graphique d'évolution des scores QCM"
              >
                <defs>
                  <linearGradient id="qcmAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-tab)" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="var(--accent-tab)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = PAD.top + plotH - (tick / 100) * plotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={PAD.left}
                        y1={y}
                        x2={W - PAD.right}
                        y2={y}
                        className="stroke-slate-200 dark:stroke-slate-800"
                        strokeWidth={1}
                      />
                      <text
                        x={PAD.left - 6}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-slate-400 text-[10px]"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {targetGradePct !== null ? (
                  <g>
                    <line
                      x1={PAD.left}
                      y1={PAD.top + plotH - (targetGradePct / 100) * plotH}
                      x2={W - PAD.right}
                      y2={PAD.top + plotH - (targetGradePct / 100) * plotH}
                      className="stroke-emerald-500"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <text
                      x={W - PAD.right}
                      y={Math.max(12, PAD.top + plotH - (targetGradePct / 100) * plotH - 4)}
                      textAnchor="end"
                      className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-bold"
                    >
                      Objectif {targetGradePct}%
                    </text>
                  </g>
                ) : null}

                {areaPath ? <path d={areaPath} fill="url(#qcmAreaGrad)" /> : null}
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--accent-tab)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {coords.map(({ x, y, pt }, idx) => {
                  const isActive =
                    activePointIdx === idx ||
                    (activePointIdx === null && idx === coords.length - 1);
                  return (
                    <g
                      key={pt.key}
                      className="cursor-pointer"
                      onMouseEnter={() => setActivePointIdx(idx)}
                      onClick={() => setActivePointIdx(idx)}
                    >
                      <circle cx={x} cy={y} r={12} fill="transparent" />
                      <circle
                        cx={x}
                        cy={y}
                        r={isActive ? 5.5 : 3.5}
                        fill="var(--accent-tab)"
                        className="stroke-white dark:stroke-slate-900"
                        strokeWidth={2}
                      />
                    </g>
                  );
                })}

                <text
                  x={PAD.left}
                  y={H - 8}
                  textAnchor="start"
                  className="fill-slate-400 text-[10px]"
                >
                  {scorePoints[0].dateLabel}
                </text>
                <text
                  x={W - PAD.right}
                  y={H - 8}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
                >
                  {scorePoints[scorePoints.length - 1].dateLabel}
                </text>
              </svg>
            </div>

            {activePoint ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 dark:text-slate-100">
                    {activePoint.ficheTitre}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activePoint.matiereNom} · {activePoint.dateLabel}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-indigo-100 px-2.5 py-1 text-xs font-extrabold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  {activePoint.score}/{activePoint.total} ({activePoint.pct}%)
                </span>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
