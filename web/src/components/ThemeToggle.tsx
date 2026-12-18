import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Accessibility, Monitor, Moon, Palette, ScrollText, Sun, Type, X } from 'lucide-react';
import type {
  AccentColorPreference,
  ReadingFontPreference,
  TextScalePreference,
  ThemePreference,
  UserPreferences,
} from '../types';
import {
  getResolvedScheme,
  saveUiPreferencesLocal,
  useUiPreferences,
} from '../lib/theme';

interface ThemeToggleProps {
  preferences?: UserPreferences;
  onUpdatePreferences?: (patch: Partial<UserPreferences>) => void;
}

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  Icon: typeof Sun;
}> = [
  { id: 'light', label: 'Clair', Icon: Sun },
  { id: 'sepia', label: 'Sépia', Icon: ScrollText },
  { id: 'dark', label: 'Sombre', Icon: Moon },
  { id: 'system', label: 'Auto', Icon: Monitor },
];

const ACCENT_OPTIONS: Array<{
  id: AccentColorPreference;
  label: string;
  swatchCls: string;
}> = [
  { id: 'indigo', label: 'Indigo', swatchCls: 'bg-indigo-600' },
  { id: 'violet', label: 'Violet', swatchCls: 'bg-violet-600' },
  { id: 'emerald', label: 'Émeraude', swatchCls: 'bg-emerald-600' },
  { id: 'amber', label: 'Ambre', swatchCls: 'bg-amber-500' },
  { id: 'rose', label: 'Framboise', swatchCls: 'bg-rose-600' },
  { id: 'sky', label: 'Azur', swatchCls: 'bg-sky-600' },
];

export function ThemeToggle({ preferences, onUpdatePreferences }: ThemeToggleProps) {
  const localPrefs = useUiPreferences();
  const activePrefs: UserPreferences = {
    ...localPrefs,
    ...(preferences ?? {}),
  };

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [desktopPos, setDesktopPos] = useState<{ top: number; right: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      if (window.innerWidth >= 640 && buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        setDesktopPos({
          top: Math.round(rect.bottom + 8),
          right: Math.max(12, Math.round(window.innerWidth - rect.right)),
        });
      } else {
        setDesktopPos(null);
      }
    };
    updatePosition();
    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, { passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !rootRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const applyPatch = (patch: Partial<UserPreferences>) => {
    const merged = { ...activePrefs, ...patch };
    saveUiPreferencesLocal(merged);
    onUpdatePreferences?.(patch);
  };

  const currentTheme: ThemePreference = activePrefs.theme ?? 'system';
  const currentFont: ReadingFontPreference = activePrefs.fontFamily ?? 'sans';
  const currentScale: TextScalePreference = activePrefs.textScale ?? 'md';
  const currentAccent: AccentColorPreference = activePrefs.accentColor ?? 'indigo';
  const highContrast = Boolean(activePrefs.highContrast);
  const relaxedSpacing = Boolean(activePrefs.relaxedSpacing);
  const resolvedScheme = getResolvedScheme();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Apparence, thème et confort de lecture"
        title="Apparence & confort de lecture"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-indigo-300 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        {currentTheme === 'sepia' ? (
          <ScrollText className="h-4 w-4 text-amber-700" aria-hidden="true" />
        ) : resolvedScheme === 'dark' ? (
          <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {open
        ? createPortal(
            <>
              <div
                className="no-print fixed inset-0 z-[65] bg-slate-950/25 sm:hidden"
                aria-hidden="true"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                }}
              />
              <div
                ref={panelRef}
                role="dialog"
                aria-label="Paramètres d'apparence"
                style={
                  desktopPos
                    ? { top: desktopPos.top, right: desktopPos.right }
                    : undefined
                }
                className={`no-print animate-fade-slide-up fixed z-[70] max-h-[80dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 ${
                  desktopPos ? 'w-72 sm:max-h-[82dvh]' : 'inset-x-3 top-16'
                }`}
              >
                <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 sm:hidden dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Apparence &amp; confort
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                Ambiance visuelle
              </p>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {THEME_OPTIONS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => applyPatch({ theme: id })}
                    className={`flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      currentTheme === id
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                <Type className="h-3.5 w-3.5" aria-hidden="true" />
                Police &amp; Taille du cours
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPatch({ fontFamily: 'sans' })}
                  className={`rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                    currentFont === 'sans'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  Sans
                </button>
                <button
                  type="button"
                  onClick={() => applyPatch({ fontFamily: 'serif' })}
                  className={`rounded-xl border px-2 py-1.5 font-serif text-[11px] font-semibold transition ${
                    currentFont === 'serif'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  Serif
                </button>
                <button
                  type="button"
                  onClick={() => applyPatch({ fontFamily: 'dyslexic' })}
                  title="Police Atkinson Hyperlegible + espacement adapté"
                  className={`rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition ${
                    currentFont === 'dyslexic'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  Dyslexie
                </button>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {(
                  [
                    { id: 'sm', label: 'A- Petit' },
                    { id: 'md', label: 'A Normal' },
                    { id: 'lg', label: 'A+ Grand' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => applyPatch({ textScale: s.id })}
                    className={`rounded-lg py-1 text-[11px] font-semibold transition ${
                      currentScale === s.id
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                <Accessibility className="h-3.5 w-3.5" aria-hidden="true" />
                Accessibilité
              </p>
              <div className="space-y-1.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={highContrast}
                  onClick={() => applyPatch({ highContrast: !highContrast })}
                  className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    highContrast
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>Contraste élevé</span>
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition ${
                      highContrast ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    aria-hidden="true"
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition mt-0.5 ${
                        highContrast ? 'translate-x-4.5' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={relaxedSpacing}
                  onClick={() => applyPatch({ relaxedSpacing: !relaxedSpacing })}
                  className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    relaxedSpacing
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>Espacement renforcé</span>
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition ${
                      relaxedSpacing ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    aria-hidden="true"
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition mt-0.5 ${
                        relaxedSpacing ? 'translate-x-4.5' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
              </div>
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Couleur d’accent
              </p>
              <div className="flex items-center justify-between gap-1.5">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => applyPatch({ accentColor: opt.id })}
                    title={opt.label}
                    aria-label={`Accent ${opt.label}`}
                    className={`h-7 w-7 rounded-full transition ${opt.swatchCls} ${
                      currentAccent === opt.id
                        ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
              </div>
            </>,
            document.body,
          )
        : null}
    </div>
  );
}
