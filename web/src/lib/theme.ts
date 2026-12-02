import { useEffect, useState } from 'react';

export type ColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

function getSystemScheme(): ColorScheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredScheme(): ColorScheme | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function updateMetaColorScheme(value: 'light dark' | ColorScheme): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = value;
  }
}

export function getResolvedScheme(): ColorScheme {
  return getStoredScheme() ?? getSystemScheme();
}

export function toggleColorScheme(): ColorScheme {
  const system = getSystemScheme();
  const current = getStoredScheme() ?? system;
  const target: ColorScheme = current === 'dark' ? 'light' : 'dark';

  try {
    if (target === system) {
      localStorage.removeItem(STORAGE_KEY);
      updateMetaColorScheme('light dark');
    } else {
      localStorage.setItem(STORAGE_KEY, target);
      updateMetaColorScheme(target);
    }
  } catch {
    updateMetaColorScheme(target);
  }

  window.dispatchEvent(new CustomEvent('revise-theme-change'));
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
