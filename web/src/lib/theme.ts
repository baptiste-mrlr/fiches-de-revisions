import { useEffect, useState } from 'react';
import type {
  AccentColorPreference,
  ReadingFontPreference,
  TextScalePreference,
  ThemePreference,
  UserPreferences,
} from '../types';

export type ColorScheme = 'light' | 'dark';

const LEGACY_STORAGE_KEY = 'color-scheme';
export const UI_PREFS_STORAGE_KEY = 'revisel3_ui_prefs_v1';

const VALID_THEMES = new Set<ThemePreference>(['system', 'light', 'dark', 'sepia']);
const VALID_FONTS = new Set<ReadingFontPreference>(['sans', 'serif', 'dyslexic']);
const VALID_SCALES = new Set<TextScalePreference>(['sm', 'md', 'lg']);
const VALID_ACCENTS = new Set<AccentColorPreference>([
  'indigo',
  'violet',
  'emerald',
  'amber',
  'rose',
  'sky',
]);

export function sanitizeUiPreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') return {};
  const input = raw as Record<string, unknown>;
  const out: UserPreferences = {};

  if (typeof input.theme === 'string' && VALID_THEMES.has(input.theme as ThemePreference)) {
    out.theme = input.theme as ThemePreference;
  }
  if (
    typeof input.fontFamily === 'string' &&
    VALID_FONTS.has(input.fontFamily as ReadingFontPreference)
  ) {
    out.fontFamily = input.fontFamily as ReadingFontPreference;
  }
  if (
    typeof input.textScale === 'string' &&
    VALID_SCALES.has(input.textScale as TextScalePreference)
  ) {
    out.textScale = input.textScale as TextScalePreference;
  }
  if (
    typeof input.accentColor === 'string' &&
    VALID_ACCENTS.has(input.accentColor as AccentColorPreference)
  ) {
    out.accentColor = input.accentColor as AccentColorPreference;
  }
  if (typeof input.dailyGoal === 'number' && Number.isFinite(input.dailyGoal)) {
    out.dailyGoal = Math.max(1, Math.min(100, Math.round(input.dailyGoal)));
  }
  if (typeof input.highContrast === 'boolean') {
    out.highContrast = input.highContrast;
  }
  if (typeof input.relaxedSpacing === 'boolean') {
    out.relaxedSpacing = input.relaxedSpacing;
  }

  return out;
}

function getSystemScheme(): ColorScheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getStoredUiPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (raw) {
      return sanitizeUiPreferences(JSON.parse(raw));
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy === 'light' || legacy === 'dark') {
      return { theme: legacy };
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

function updateMetaColorScheme(value: 'light dark' | ColorScheme): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = value;
  }
}

export function applyUiPreferences(prefs: UserPreferences = getStoredUiPreferences()): void {
  if (typeof document === 'undefined') return;
  const theme = prefs.theme ?? 'system';
  const system = getSystemScheme();

  if (theme === 'dark') {
    updateMetaColorScheme('dark');
    document.documentElement.dataset.theme = 'dark';
  } else if (theme === 'light') {
    updateMetaColorScheme('light');
    document.documentElement.dataset.theme = 'light';
  } else if (theme === 'sepia') {
    updateMetaColorScheme('light');
    document.documentElement.dataset.theme = 'sepia';
  } else {
    updateMetaColorScheme('light dark');
    document.documentElement.dataset.theme = system;
  }

  document.documentElement.dataset.font = prefs.fontFamily ?? 'sans';
  document.documentElement.dataset.accent = prefs.accentColor ?? 'indigo';
  document.documentElement.dataset.contrast = prefs.highContrast ? 'high' : 'normal';
  document.documentElement.dataset.spacing = prefs.relaxedSpacing ? 'relaxed' : 'normal';
}

export function saveUiPreferencesLocal(prefs: UserPreferences): UserPreferences {
  const clean = sanitizeUiPreferences(prefs);
  try {
    localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(clean));
    if (clean.theme === 'dark') {
      localStorage.setItem(LEGACY_STORAGE_KEY, 'dark');
    } else if (clean.theme === 'light' || clean.theme === 'sepia') {
      localStorage.setItem(LEGACY_STORAGE_KEY, 'light');
    } else {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  applyUiPreferences(clean);
  window.dispatchEvent(new CustomEvent('revise-theme-change'));
  return clean;
}

export function getResolvedScheme(): ColorScheme {
  const prefs = getStoredUiPreferences();
  const theme = prefs.theme ?? 'system';
  if (theme === 'dark') return 'dark';
  if (theme === 'light' || theme === 'sepia') return 'light';
  return getSystemScheme();
}

export function toggleColorScheme(): ColorScheme {
  const currentPrefs = getStoredUiPreferences();
  const resolved = getResolvedScheme();
  const target: ThemePreference = resolved === 'dark' ? 'light' : 'dark';
  saveUiPreferencesLocal({ ...currentPrefs, theme: target });
  return target;
}

export function useResolvedColorScheme(): ColorScheme {
  const [scheme, setScheme] = useState<ColorScheme>(() => getResolvedScheme());

  useEffect(() => {
    const sync = () => setScheme(getResolvedScheme());
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    mq.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('revise-theme-change', sync);

    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('revise-theme-change', sync);
    };
  }, []);

  return scheme;
}

export function useUiPreferences(): UserPreferences {
  const [prefs, setPrefs] = useState<UserPreferences>(() => getStoredUiPreferences());

  useEffect(() => {
    const sync = () => {
      const next = getStoredUiPreferences();
      applyUiPreferences(next);
      setPrefs(next);
    };
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('revise-theme-change', sync);

    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('revise-theme-change', sync);
    };
  }, []);

  return prefs;
}
