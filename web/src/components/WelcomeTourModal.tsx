import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cloud,
  Layers,
  LogIn,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';

export const WELCOME_TOUR_KEY = 'revisel3_welcome_tour_v1';

interface WelcomeTourModalProps {
  open: boolean;
  isSignedIn: boolean;
  onClose: () => void;
  onOpenAuth: () => void;
}

const STEPS = [
  {
    Icon: BookOpen,
    badge: 'Étape 1 / 3 · Vos cours',
    title: 'Tout le semestre L3 MDO structuré',
    description:
      'Retrouvez vos fiches par UE et matière, un glossaire A–Z automatique des définitions et formules, le mode Récitation active pour vous tester en lisant et l’export PDF A4 propre.',
    colorCls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  {
    Icon: Layers,
    badge: 'Étape 2 / 3 · Révision active',
    title: 'Flashcards 3D, QCM, favoris & notes',
    description:
      'Retenez efficacement avec les flashcards retournables (ou glisser sur mobile), les QCM corrigés, le surlignage couleur, votre carnet personnel et le calendrier des partiels.',
    colorCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  {
    Icon: Cloud,
    badge: 'Étape 3 / 3 · PC & Mobile',
    title: 'Synchronisation Cloud & app hors-ligne',
    description:
      'Créez un compte gratuit pour retrouver votre progression, vos thèmes (Clair / Sépia / Sombre) et vos notes sur tous vos appareils, même sans connexion Internet grâce à l’application installable.',
    colorCls: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
] as const;

export function hasSeenWelcomeTour(): boolean {
  try {
    return localStorage.getItem(WELCOME_TOUR_KEY) === 'done';
  } catch {
    return true;
  }
}

export function markWelcomeTourSeen(): void {
  try {
    localStorage.setItem(WELCOME_TOUR_KEY, 'done');
  } catch {
    // Ignore storage errors
  }
}

export function WelcomeTourModal({
  open,
  isSignedIn,
  onClose,
  onOpenAuth,
}: WelcomeTourModalProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStepIdx(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markWelcomeTourSeen();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const step = STEPS[stepIdx];
  const Icon = step.Icon;
  const isLast = stepIdx === STEPS.length - 1;

  const finish = () => {
    markWelcomeTourSeen();
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-tour-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) finish();
      }}
    >
      <div className="animate-fade-slide-up w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Sparkles className="h-3 w-3 text-indigo-500" aria-hidden="true" />
            {step.badge}
          </span>
          <button
            type="button"
            onClick={finish}
            aria-label="Passer la visite guidée"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-6 text-center">
          <span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${step.colorCls}`}>
            <Icon className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2
            id="welcome-tour-title"
            className="mt-4 text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50"
          >
            {step.title}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {step.description}
          </p>

          {isLast && !isSignedIn ? (
            <button
              type="button"
              onClick={() => {
                finish();
                onOpenAuth();
              }}
              className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Me connecter / Créer mon compte
            </button>
          ) : isLast ? (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              Compte déjà actif — bonnes révisions !
            </p>
          ) : null}
        </div>

        {/* Step dots + controls */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-1.5">
            {STEPS.map((s, idx) => (
              <button
                key={s.badge}
                type="button"
                aria-label={`Aller à l'étape ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIdx ? 'w-6 bg-indigo-600' : 'w-2 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stepIdx > 0 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Retour
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Passer
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={finish}
                className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
              >
                Commencer
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
                className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Suivant
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
