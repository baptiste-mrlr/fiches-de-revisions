import { Moon, Sun } from 'lucide-react';
import { toggleColorScheme, useResolvedColorScheme } from '../lib/theme';

export function ThemeToggle() {
  const scheme = useResolvedColorScheme();
  const isDark = scheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => toggleColorScheme()}
      aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {isDark ? <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
    </button>
  );
}
