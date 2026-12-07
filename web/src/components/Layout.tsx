import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { GraduationCap, Search } from 'lucide-react';
import type { Fiche, Matiere } from '../types';
import { ThemeToggle } from './ThemeToggle';
import { SearchDialog } from './SearchDialog';

interface LayoutProps {
  children: ReactNode;
  fiches: Fiche[];
  matieres: Matiere[];
}

export function Layout({ children, fiches, matieres }: LayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm sm:text-base">Fiches de révisions L3 MDO</span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                IAE de Valenciennes
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-600 transition hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700"
            >
              <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span className="hidden sm:inline">Rechercher une notion…</span>
              <span className="sm:hidden">Rechercher</span>
              <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                Ctrl K
              </kbd>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="no-print border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Fiches de révisions L3 MDO · Licence 3 Management des Organisations — IAE de Valenciennes · Application statique compatible GitHub Pages
      </footer>

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        fiches={fiches}
        matieres={matieres}
      />
    </div>
  );
}
