import { Link, useLocation } from 'react-router-dom';
import { BookMarked, BookOpen, LayoutGrid, Search, User } from 'lucide-react';
import type { Fiche } from '../types';
import type { SyncState } from '../lib/storage';

interface MobileBottomNavProps {
  resumeFiche: Fiche | null;
  isSignedIn: boolean;
  syncState: SyncState;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
}

export function MobileBottomNav({
  resumeFiche,
  isSignedIn,
  syncState,
  onOpenSearch,
  onOpenAccount,
}: MobileBottomNavProps) {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const isStudy = pathname.startsWith('/matiere/');
  const isGlossary = pathname === '/glossaire';
  const isProfile = pathname === '/profil' || pathname === '/admin';

  const resumeTo = resumeFiche
    ? `/matiere/${resumeFiche.matiere}/${resumeFiche.slug}`
    : '/';

  return (
    <nav
      aria-label="Navigation principale mobile"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg sm:hidden dark:border-slate-800/90 dark:bg-slate-950/95"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid h-15 grid-cols-5 items-center px-1">
        <Link
          to="/"
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
            isHome
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          <span>Accueil</span>
        </Link>

        <Link
          to={resumeTo}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
            isStudy
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <span>Reprendre</span>
        </Link>

        <Link
          to="/glossaire"
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
            isGlossary
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <BookMarked className="h-5 w-5" aria-hidden="true" />
          <span>Glossaire</span>
        </Link>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span>Recherche</span>
        </button>

        <button
          type="button"
          onClick={onOpenAccount}
          className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
            isProfile
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <span className="relative">
            <User className="h-5 w-5" aria-hidden="true" />
            {isSignedIn ? (
              <span
                className={`absolute -top-0.5 -right-1 h-2 w-2 rounded-full ring-2 ring-white dark:ring-slate-950 ${
                  syncState === 'error' ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
            ) : null}
          </span>
          <span>{isSignedIn ? 'Compte' : 'Connexion'}</span>
        </button>
      </div>
    </nav>
  );
}
