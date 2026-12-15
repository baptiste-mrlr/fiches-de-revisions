import { useEffect, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, SkipForward, Timer, X } from 'lucide-react';
import { getTodayLocalIso } from '../lib/storage';

interface PomodoroWidgetProps {
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
}

type PresetKey = '25-5' | '50-10';
type PhaseKey = 'focus' | 'break';

const PRESETS: Record<PresetKey, { label: string; focusSec: number; breakSec: number }> = {
  '25-5': { label: '25 / 5 min', focusSec: 25 * 60, breakSec: 5 * 60 },
  '50-10': { label: '50 / 10 min', focusSec: 50 * 60, breakSec: 10 * 60 },
};

const TODAY_COUNT_KEY = 'revisel3_pomodoro_count_v1';

function loadTodaySessions(): number {
  try {
    const raw = localStorage.getItem(TODAY_COUNT_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    return parsed.date === getTodayLocalIso() ? Number(parsed.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveTodaySessions(count: number): void {
  try {
    localStorage.setItem(
      TODAY_COUNT_KEY,
      JSON.stringify({ date: getTodayLocalIso(), count }),
    );
  } catch {
    // Ignore storage errors
  }
}

function playGentleChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.16);
      gain.gain.setValueAtTime(0.08, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.38);
    });
  } catch {
    // Ignore blocked audio contexts
  }
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PomodoroWidget({ open, onToggleOpen, onClose }: PomodoroWidgetProps) {
  const [preset, setPreset] = useState<PresetKey>('25-5');
  const [phase, setPhase] = useState<PhaseKey>('focus');
  const [secondsLeft, setSecondsLeft] = useState(PRESETS['25-5'].focusSec);
  const [running, setRunning] = useState(false);
  const [sessionsToday, setSessionsToday] = useState<number>(() => loadTodaySessions());

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        playGentleChime();
        setPhase((curPhase) => {
          if (curPhase === 'focus') {
            setSessionsToday((c) => {
              const nextCount = c + 1;
              saveTodaySessions(nextCount);
              return nextCount;
            });
            setSecondsLeft(PRESETS[preset].breakSec);
            return 'break';
          }
          setSecondsLeft(PRESETS[preset].focusSec);
          return 'focus';
        });
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, preset]);

  const selectPreset = (next: PresetKey) => {
    setRunning(false);
    setPreset(next);
    setPhase('focus');
    setSecondsLeft(PRESETS[next].focusSec);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(phase === 'focus' ? PRESETS[preset].focusSec : PRESETS[preset].breakSec);
  };

  const skipPhase = () => {
    setRunning(false);
    const nextPhase: PhaseKey = phase === 'focus' ? 'break' : 'focus';
    setPhase(nextPhase);
    setSecondsLeft(nextPhase === 'focus' ? PRESETS[preset].focusSec : PRESETS[preset].breakSec);
  };

  const isDirty = running || phase === 'break' || secondsLeft !== PRESETS[preset].focusSec;

  if (!open && !isDirty) {
    return null;
  }

  // Minimized live floating pill when collapsed while active
  if (!open) {
    return (
      <div className="no-print fixed bottom-20 left-3.5 z-40 sm:bottom-5 sm:left-5">
        <div className="animate-fade-slide-up flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
          <button
            type="button"
            onClick={onToggleOpen}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100"
            aria-label="Ouvrir le minuteur Pomodoro"
          >
            {phase === 'focus' ? (
              <Timer className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            ) : (
              <Coffee className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            )}
            <span className="tabular-nums">{formatClock(secondsLeft)}</span>
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Mettre en pause' : 'Reprendre le minuteur'}
            className="rounded-full bg-slate-100 p-1 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Minuteur Pomodoro"
      className="no-print animate-fade-slide-up fixed bottom-20 left-3.5 z-40 w-[calc(100vw-1.75rem)] max-w-xs rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xl backdrop-blur-md sm:bottom-5 sm:left-5 dark:border-slate-800 dark:bg-slate-900/95"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              phase === 'focus'
                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
            }`}
          >
            {phase === 'focus' ? (
              <Timer className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Coffee className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {phase === 'focus' ? 'Session Focus' : 'Pause récupération'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {sessionsToday} cycle{sessionsToday > 1 ? 's' : ''} terminé{sessionsToday > 1 ? 's' : ''} aujourd’hui
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Réduire le minuteur"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => selectPreset(key)}
            className={`rounded-lg py-1 text-[11px] font-semibold transition ${
              preset === key
                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {PRESETS[key].label}
          </button>
        ))}
      </div>

      <div className="my-4 text-center">
        <span className="font-mono text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
          {formatClock(secondsLeft)}
        </span>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-white shadow-xs transition ${
            phase === 'focus'
              ? 'bg-indigo-600 hover:bg-indigo-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          {running ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Démarrer
            </>
          )}
        </button>
        <button
          type="button"
          onClick={resetTimer}
          title="Réinitialiser"
          aria-label="Réinitialiser le minuteur"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={skipPhase}
          title="Passer à la phase suivante"
          aria-label="Passer à la phase suivante"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <SkipForward className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
