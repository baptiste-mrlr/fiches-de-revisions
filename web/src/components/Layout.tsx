import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Cloud,
  CloudOff,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Smartphone,
  Timer,
  User,
  UserCheck,
  UserCog,
  WifiOff,
  X,
} from 'lucide-react';
import type { Fiche, Matiere, UserPreferences, UserProfileInfo } from '../types';
import { useAuth } from '../lib/auth';
import type { SyncState } from '../lib/storage';
import { ThemeToggle } from './ThemeToggle';
import { SearchDialog } from './SearchDialog';
import { MobileBottomNav } from './MobileBottomNav';
import { UserAvatar, getFullDisplayName } from './UserAvatar';
import { WhatsNewPopover } from './WhatsNewPopover';
import { PomodoroWidget } from './PomodoroWidget';
import { CelebrationToast } from './CelebrationToast';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { WelcomeTourModal, hasSeenWelcomeTour } from './WelcomeTourModal';
import { AppUpdateToast } from './AppUpdateToast';

interface LayoutProps {
  children: ReactNode;
  fiches: Fiche[];
  matieres: Matiere[];
  resumeFiche: Fiche | null;
  userProfile?: UserProfileInfo;
  preferences?: UserPreferences;
  onUpdatePreferences?: (patch: Partial<UserPreferences>) => void;
  lastSeenNewsAt?: string;
  onMarkNewsSeen?: (latestIso: string) => void;
  syncState: SyncState;
  isStandalone: boolean;
  isOnline: boolean;
  offlineCacheReady?: boolean;
  updateAvailable?: boolean;
  isUpdating?: boolean;
  onApplyAppUpdate?: () => void;
  onOpenAuth: () => void;
  onOpenNewFiche: () => void;
  onOpenAdminEmails: () => void;
  onOpenInstallApp: () => void;
}

export function Layout({
  children,
  fiches,
  matieres,
  resumeFiche,
  userProfile,
  preferences,
  onUpdatePreferences,
  lastSeenNewsAt,
  onMarkNewsSeen,
  syncState,
  isStandalone,
  isOnline,
  offlineCacheReady = false,
  updateAvailable = false,
  isUpdating = false,
  onApplyAppUpdate,
  onOpenAuth,
  onOpenNewFiche,
  onOpenAdminEmails,
  onOpenInstallApp,
}: LayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(() => !hasSeenWelcomeTour());
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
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
    if (!updateAvailable) {
      setUpdateDismissed(false);
    }
  }, [updateAvailable]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setAccountMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
        ) {
          return;
        }
        if (document.querySelector('[role="dialog"]')) return;
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || mobileMenuRef.current?.contains(target)) {
        return;
      }
      // On mobile (desktop dropdown hidden via sm:block), the dark backdrop onClick handles closing cleanly
      if (!menuRef.current || menuRef.current.offsetParent === null) {
        return;
      }
      setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [accountMenuOpen]);

  const displayLabel = getFullDisplayName(userProfile, user?.displayName, user?.email);

  const handleMobileAccountClick = () => {
    setAccountMenuOpen((o) => !o);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 sm:h-15 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
              <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-[14px] sm:text-base">Fiches de révisions L3 MDO</span>
              <span className="truncate text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400">
                IAE de Valenciennes
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Glossaire link on desktop */}
            <Link
              to="/glossaire"
              title="Glossaire, Auteurs & Formules"
              className={`hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
                pathname === '/glossaire'
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
              <span className="hidden lg:inline">Glossaire</span>
            </Link>

            {/* Search button hidden on mobile because MobileBottomNav holds Recherche */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Rechercher une notion"
              className="hidden sm:inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-600 transition hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-700"
            >
              <Search className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span className="hidden md:inline">Rechercher…</span>
              <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 xl:inline dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setPomodoroOpen((o) => !o)}
              aria-label="Ouvrir le minuteur Pomodoro"
              title="Minuteur Pomodoro (25/5 ou 50/10)"
              className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                pomodoroOpen
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Timer className="h-4 w-4" aria-hidden="true" />
            </button>

            {updateAvailable && updateDismissed ? (
              <button
                type="button"
                onClick={() => setUpdateDismissed(false)}
                title="Nouvelle version disponible — cliquer pour mettre à jour"
                aria-label="Nouvelle version disponible"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-2.5 text-xs font-bold text-indigo-700 shadow-2xs transition hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-900/70"
              >
                <span
                  className="h-2 w-2 animate-pulse rounded-full bg-indigo-500"
                  aria-hidden="true"
                />
                <span>MÀJ</span>
              </button>
            ) : null}

            <WhatsNewPopover
              fiches={fiches}
              matieres={matieres}
              lastSeenNewsAt={lastSeenNewsAt}
              onMarkAllSeen={(latestIso) => onMarkNewsSeen?.(latestIso)}
            />

            {!isStandalone ? (
              <button
                type="button"
                onClick={onOpenInstallApp}
                title="Installer l’application mobile"
                aria-label="Installer l’application mobile"
                className="hidden sm:inline-flex h-9 w-9 lg:h-auto lg:w-auto items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white lg:px-3 lg:py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700"
              >
                <Smartphone className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span className="hidden lg:inline">Installer l’app</span>
              </button>
            ) : null}

            {isAdmin ? (
              <button
                type="button"
                onClick={onOpenNewFiche}
                className="inline-flex h-9 sm:h-auto items-center gap-1.5 rounded-xl bg-indigo-600 px-2.5 sm:px-3 sm:py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Nouvelle fiche</span>
                <span className="sm:hidden">Fiche</span>
              </button>
            ) : null}

            {user ? (
              <div className="hidden sm:block relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-label="Menu du compte"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <UserAvatar
                    profile={userProfile}
                    displayName={user.displayName}
                    email={user.email}
                    authPhotoUrl={user.photoURL}
                    size="xs"
                  />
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
                      <Link
                        to="/profil"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-100 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
                      >
                        <UserCog className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                        Mon profil &amp; statistiques
                      </Link>

                      {isAdmin ? (
                        <>
                          <Link
                            to="/admin"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                          >
                            <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                            Tableau de bord Admin
                          </Link>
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
                        </>
                      ) : null}

                      {offlineCacheReady ? (
                        <p className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Cache hors-ligne prêt ✓
                        </p>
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
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  to="/profil"
                  aria-label="Mon profil et statistiques locales"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">Profil</span>
                </Link>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  aria-label="Connexion ou création de compte"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Connexion / Compte
                </button>
              </div>
            )}

            <ThemeToggle preferences={preferences} onUpdatePreferences={onUpdatePreferences} />
          </div>
        </div>

        {!isOnline ? (
          <div className="border-t border-slate-200 bg-slate-100 px-4 py-1.5 text-center text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              Mode hors-ligne actif : tes fiches restent consultables et seront resynchronisées dès le retour du réseau.
            </span>
          </div>
        ) : null}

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

      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-6 sm:py-8">
        <div key={location.pathname} className="page-transition-enter">
          {children}
        </div>
      </main>

      <footer className="no-print border-t border-slate-200 px-4 pt-6 pb-24 sm:pb-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p>Fiches de révisions L3 MDO — IAE de Valenciennes · Synchronisation cloud &amp; export A4</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="underline decoration-slate-300 underline-offset-2 hover:text-indigo-600 dark:decoration-slate-700 dark:hover:text-indigo-400"
          >
            Raccourcis clavier (?)
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="underline decoration-slate-300 underline-offset-2 hover:text-indigo-600 dark:decoration-slate-700 dark:hover:text-indigo-400"
          >
            Visite guidée
          </button>
        </div>
      </footer>

      {/* Mobile account bottom-sheet when opened from MobileBottomNav */}
      {accountMenuOpen ? (
        <div
          className="no-print fixed inset-0 z-[65] flex items-end bg-slate-950/50 sm:hidden backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAccountMenuOpen(false);
          }}
        >
          <div
            ref={mobileMenuRef}
            className="w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
          >
            <div className="mb-3 flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar
                  profile={userProfile}
                  displayName={user?.displayName}
                  email={user?.email}
                  authPhotoUrl={user?.photoURL}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    {displayLabel}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {user?.email ?? 'Profil local (sans compte cloud)'}
                  </p>
                  {user ? (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {syncState === 'synced' ? 'Synchronisé dans le cloud' : 'Synchronisation…'}
                    </p>
                  ) : null}
                  {offlineCacheReady ? (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Mode hors-ligne prêt ✓
                    </p>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAccountMenuOpen(false)}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2">
              {user ? (
                <Link
                  to="/profil"
                  onClick={() => setAccountMenuOpen(false)}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-indigo-600 px-3.5 text-sm font-semibold text-white shadow-xs"
                >
                  <UserCog className="h-4 w-4" aria-hidden="true" />
                  Ouvrir mon profil complet
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenAuth();
                    }}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-indigo-600 px-3.5 text-sm font-semibold text-white shadow-xs"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Se connecter / Créer un compte cloud
                  </button>
                  <Link
                    to="/profil"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-slate-100 px-3.5 text-sm font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <UserCog className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                    Mon profil &amp; statistiques locales
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setPomodoroOpen((o) => !o);
                }}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-slate-100 px-3.5 text-sm font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100"
              >
                <Timer className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                Minuteur Pomodoro (25/5 min)
              </button>

              {!isStandalone ? (
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onOpenInstallApp();
                  }}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-slate-100 px-3.5 text-sm font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Smartphone className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                  Installer l’application mobile
                </button>
              ) : null}
              {isAdmin ? (
                <>
                  <Link
                    to="/admin"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-indigo-50 px-3.5 text-sm font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Tableau de bord Admin
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenNewFiche();
                    }}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-indigo-50 px-3.5 text-sm font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Créer une nouvelle fiche
                  </button>
                </>
              ) : null}
              {isPrimaryAdmin ? (
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onOpenAdminEmails();
                  }}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-slate-100 px-3.5 text-sm font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Shield className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                  Gérer les accès Admin
                </button>
              ) : null}
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    void logout();
                  }}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-rose-50 px-3.5 text-sm font-semibold text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Se déconnecter
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <MobileBottomNav
        resumeFiche={resumeFiche}
        isSignedIn={Boolean(user)}
        syncState={syncState}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAccount={handleMobileAccountClick}
      />

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        fiches={fiches}
        matieres={matieres}
        isAdmin={isAdmin}
        onChangeTheme={(theme) => onUpdatePreferences?.({ theme })}
        onTogglePomodoro={() => setPomodoroOpen((o) => !o)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenNewFiche={onOpenNewFiche}
      />

      <PomodoroWidget
        open={pomodoroOpen}
        onToggleOpen={() => setPomodoroOpen(true)}
        onClose={() => setPomodoroOpen(false)}
      />

      <CelebrationToast />

      {updateAvailable && !updateDismissed && onApplyAppUpdate ? (
        <AppUpdateToast
          isUpdating={isUpdating}
          onApplyUpdate={onApplyAppUpdate}
          onDismiss={() => setUpdateDismissed(true)}
        />
      ) : null}

      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <WelcomeTourModal
        open={tourOpen}
        isSignedIn={Boolean(user)}
        onClose={() => setTourOpen(false)}
        onOpenAuth={onOpenAuth}
      />
    </div>
  );
}
