import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  GraduationCap,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
} from 'lucide-react';
import type { Fiche, Matiere } from '../types';
import { useAuth } from '../lib/auth';
import type { SyncState } from '../lib/storage';
import { ThemeToggle } from './ThemeToggle';
import { SearchDialog } from './SearchDialog';

interface LayoutProps {
  children: ReactNode;
  fiches: Fiche[];
  matieres: Matiere[];
  syncState: SyncState;
  onOpenAuth: () => void;
  onOpenNewFiche: () => void;
  onOpenAdminEmails: () => void;
}

export function Layout({
  children,
  fiches,
  matieres,
  syncState,
  onOpenAuth,
  onOpenNewFiche,
  onOpenAdminEmails,
}: LayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const {
    user,
    isAdmin,
    isPrimaryAdmin,
    needsAdminEmailVerification,
    resendAdminVerification,
    refreshUserToken,
    logout,
  } = useAuth();
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setAccountMenuOpen(false);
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

  const displayLabel = user?.displayName?.trim() || user?.email?.split('@')[0] || 'Mon compte';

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
              <span className="hidden md:inline">Rechercher une notion…</span>
              <span className="md:hidden">Rechercher</span>
              <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 md:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                Ctrl K
              </kbd>
            </button>

            {isAdmin ? (
              <button
                type="button"
                onClick={onOpenNewFiche}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Nouvelle fiche
              </button>
            ) : null}

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {syncState === 'synced' ? (
                    <Cloud className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  ) : syncState === 'error' ? (
                    <CloudOff className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-500" aria-hidden="true" />
                  )}
                  <span className="max-w-[110px] truncate">{displayLabel}</span>
                  {isAdmin ? (
                    <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      Admin
                    </span>
                  ) : null}
                </button>

                {accountMenuOpen ? (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                        {displayLabel}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {user.email}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                        <UserCheck className="h-3 w-3" aria-hidden="true" />
                        {syncState === 'synced'
                          ? 'Synchronisé dans le cloud'
                          : syncState === 'error'
                            ? 'Erreur de synchronisation'
                            : 'Synchronisation…'}
                      </p>
                    </div>

                    <div className="mt-1 space-y-1">
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onOpenNewFiche();
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Créer une nouvelle fiche
                        </button>
                      ) : null}

                      {isPrimaryAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onOpenAdminEmails();
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Shield className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                          Gérer les accès Admin
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Se déconnecter
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Connexion / Compte</span>
                <span className="sm:hidden">Connexion</span>
              </button>
            )}

            <ThemeToggle />
          </div>
        </div>

        {needsAdminEmailVerification ? (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                Vérifie ton adresse e-mail ({user?.email}) via le lien reçu pour activer le mode Admin.
              </span>
              <div className="flex items-center gap-2">
                {verifyFeedback ? <span className="font-semibold">{verifyFeedback}</span> : null}
                <button
                  type="button"
                  onClick={async () => {
                    await resendAdminVerification();
                    setVerifyFeedback('Lien renvoyé !');
                  }}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-100"
                >
                  Renvoyer l’e-mail
                </button>
                <button
                  type="button"
                  onClick={() => void refreshUserToken()}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                >
                  J’ai validé
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="no-print border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Fiches de révisions L3 MDO · Licence 3 Management des Organisations — IAE de Valenciennes · Synchronisation cloud &amp; export A4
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
