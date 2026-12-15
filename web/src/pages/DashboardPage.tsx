import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  FileText,
  History,
  Layers,
  LogIn,
  Plus,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { ContentIndex, Fiche, FicheStatutRevision } from '../types';
import type { SyncState } from '../lib/storage';
import { getMatiereColors, getMatiereIcon } from '../lib/palette';
import { ProgressRing } from '../components/ProgressRing';

interface DashboardPageProps {
  index: ContentIndex;
  getFicheStatus: (ficheId: string) => FicheStatutRevision;
  lastVisitedFiche: Fiche | null;
  onExportProgress: () => void;
  onImportProgress: (file: File) => Promise<{ ok: boolean; message: string }>;
  isSignedIn: boolean;
  syncState: SyncState;
  isAdmin: boolean;
  showInstallBanner: boolean;
  onOpenAuth: () => void;
  onOpenNewFiche: () => void;
  onOpenInstallApp: () => void;
  onDismissInstallBanner: () => void;
}

type FilterKey = 'all' | FicheStatutRevision;

const STATUT_BADGE: Record<FicheStatutRevision, { label: string; cls: string }> = {
  a_voir: {
    label: 'À voir',
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  en_cours: {
    label: 'En cours',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  maitrisee: {
    label: 'Maîtrisée',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
};

export function DashboardPage({
  index,
  getFicheStatus,
  lastVisitedFiche,
  onExportProgress,
  onImportProgress,
  isSignedIn,
  syncState,
  isAdmin,
  showInstallBanner,
  onOpenAuth,
  onOpenNewFiche,
  onOpenInstallApp,
  onDismissInstallBanner,
}: DashboardPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterKey>('all');

  const totalFiches = index.fiches.length;
  const masteredFiches = index.fiches.filter((f) => getFicheStatus(f.id) === 'maitrisee').length;
  const inProgressFiches = index.fiches.filter((f) => getFicheStatus(f.id) === 'en_cours').length;
  const toSeeFiches = totalFiches - masteredFiches - inProgressFiches;
  const globalPercent = totalFiches > 0 ? Math.round((masteredFiches / totalFiches) * 100) : 0;

  const matiereBySlug = useMemo(
    () => new Map(index.matieres.map((m) => [m.slug, m])),
    [index.matieres],
  );

  const filteredFiches = useMemo(() => {
    if (statusFilter === 'all') return [];
    return index.fiches.filter((f) => getFicheStatus(f.id) === statusFilter);
  }, [index.fiches, statusFilter, getFicheStatus]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await onImportProgress(file);
    setImportFeedback(res);
    e.target.value = '';
  };

  const recentMatiere = lastVisitedFiche ? matiereBySlug.get(lastVisitedFiche.matiere) : undefined;
  const recentColors = recentMatiere ? getMatiereColors(recentMatiere.couleur) : undefined;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Bannière mobile d'installation PWA (masquée si déjà installée ou fermée) */}
      {showInstallBanner ? (
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white p-3.5 shadow-xs sm:hidden dark:border-indigo-900/70 dark:from-indigo-950/50 dark:to-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-50">
                Installer ReviseL3 MDO sur mobile
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Plein écran &amp; révisions hors-ligne
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenInstallApp}
              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              Installer
            </button>
            <button
              type="button"
              onClick={onDismissInstallBanner}
              aria-label="Masquer cette suggestion"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}

      {/* Hero / Progression globale Premium */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/40 p-5 shadow-xs sm:p-8 dark:border-slate-800 dark:from-indigo-950/35 dark:via-slate-900 dark:to-slate-900">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100/80 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {index.projet.formation} · {index.projet.etablissement}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              Tableau de bord de révision
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Accède à tes fiches par UE et matière, entraîne-toi avec les flashcards 3D et QCM mode focus, annote tes cours et exporte chaque fiche au format PDF A4.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isSignedIn ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  {syncState === 'synced'
                    ? 'Compte connecté · Synchronisé en temps réel'
                    : syncState === 'error'
                      ? 'Erreur de synchronisation cloud'
                      : 'Synchronisation en cours…'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 dark:border-indigo-900/60 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Créer un compte pour synchroniser PC &amp; mobile
                </button>
              )}

              {isAdmin ? (
                <button
                  type="button"
                  onClick={onOpenNewFiche}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Créer une fiche
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/90 p-4 shadow-xs sm:min-w-[310px] dark:border-slate-800 dark:bg-slate-950/70">
            <div className="flex items-center gap-4">
              <ProgressRing
                percent={globalPercent}
                size={76}
                strokeWidth={7}
                colorHex="#4f46e5"
                sublabel="maîtrise"
              />
              <div className="flex-1 space-y-1 text-xs">
                <p className="font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Avancement global
                </p>
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>Maîtrisées</span>
                  <strong className="text-emerald-600 dark:text-emerald-400">{masteredFiches}</strong>
                </div>
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>En cours</span>
                  <strong className="text-amber-600 dark:text-amber-400">{inProgressFiches}</strong>
                </div>
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>À voir</span>
                  <strong>{toSeeFiches} / {totalFiches}</strong>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={onExportProgress}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Exporter JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Importer JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Importer un fichier JSON de progression"
              />
            </div>
            {importFeedback ? (
              <p
                className={`text-xs font-medium ${
                  importFeedback.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {importFeedback.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Carte « Reprendre ma dernière révision » */}
      {lastVisitedFiche && recentMatiere && recentColors ? (
        <Link
          to={`/matiere/${lastVisitedFiche.matiere}/${lastVisitedFiche.slug}`}
          className={`group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center dark:border-slate-800 ${recentColors.heroGradient} ${recentColors.border}`}
        >
          <div className="flex items-start gap-3.5">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${recentColors.iconBg}`}>
              <History className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold tracking-wide uppercase ${recentColors.accentText}`}>
                  Reprendre ma dernière révision
                </span>
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${recentColors.badge}`}>
                  {recentMatiere.nomCourt}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-slate-50">
                {lastVisitedFiche.titre}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lastVisitedFiche.chapitre} · {lastVisitedFiche.flashcards.length} flashcards · {lastVisitedFiche.qcm.length} QCM
              </p>
            </div>
          </div>

          <span
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition group-hover:opacity-95"
            style={{ backgroundColor: recentColors.hex }}
          >
            Continuer la fiche
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      ) : null}

      {/* Filtres rapides par statut */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(
          [
            { key: 'all', label: `Toutes les matières (${index.matieres.length})` },
            { key: 'a_voir', label: `À voir (${toSeeFiches})` },
            { key: 'en_cours', label: `En cours (${inProgressFiches})` },
            { key: 'maitrisee', label: `Maîtrisées (${masteredFiches})` },
          ] as const
        ).map((item) => {
          const active = statusFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {statusFilter !== 'all' ? (
        <section className="space-y-4">
          {filteredFiches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Aucune fiche dans la catégorie « {STATUT_BADGE[statusFilter].label} » pour le moment.
              </p>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Revenir à toutes les matières
              </button>
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {filteredFiches.map((fiche) => {
                const mat = matiereBySlug.get(fiche.matiere);
                const colors = getMatiereColors(mat?.couleur ?? 'indigo');
                const badge = STATUT_BADGE[getFicheStatus(fiche.id)];
                return (
                  <Link
                    key={fiche.id}
                    to={`/matiere/${fiche.matiere}/${fiche.slug}`}
                    className={`group flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${colors.border}`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${colors.badge}`}>
                          {mat?.nomCourt ?? fiche.matiere}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                        {fiche.titre}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{fiche.chapitre}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {fiche.duree_lecture} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          {fiche.flashcards.length} cartes
                        </span>
                      </div>
                      <span className={`inline-flex items-center gap-1 font-semibold ${colors.accentText}`}>
                        Réviser
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Groupes par UE */
        <div className="space-y-8">
          {[...index.ues]
            .sort((a, b) => a.ordre - b.ordre)
            .map((ue) => {
              const matieresUe = index.matieres
                .filter((m) => m.ueId === ue.id)
                .sort((a, b) => a.numero - b.numero);

              return (
                <section key={ue.id} className="space-y-4">
                  <div className="border-b border-slate-200 pb-2 dark:border-slate-800">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{ue.nom}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{ue.description}</p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {matieresUe.map((matiere) => {
                      const matFiches = index.fiches.filter((f) => f.matiere === matiere.slug);
                      const matMastered = matFiches.filter((f) => getFicheStatus(f.id) === 'maitrisee').length;
                      const pct = matFiches.length > 0 ? Math.round((matMastered / matFiches.length) * 100) : 0;
                      const Icon = getMatiereIcon(matiere.icone);
                      const colors = getMatiereColors(matiere.couleur);

                      return (
                        <Link
                          key={matiere.slug}
                          to={`/matiere/${matiere.slug}`}
                          className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${colors.border}`}
                        >
                          <div>
                            <div className={`p-5 pb-4 ${colors.heroGradient}`}>
                              <div className="flex items-start justify-between gap-3">
                                <div className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-2xs ${colors.iconBg}`}>
                                  <Icon className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${colors.badge}`}>
                                  <FileText className="h-3 w-3" aria-hidden="true" />
                                  {matFiches.length} fiche{matFiches.length > 1 ? 's' : ''}
                                </span>
                              </div>

                              <h3 className="mt-3.5 text-base font-bold text-slate-900 dark:text-slate-50">
                                {matiere.nom}
                              </h3>
                            </div>

                            <p className="px-5 pt-2 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                              {matiere.description}
                            </p>
                          </div>

                          <div className="mt-4 space-y-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800/80">
                            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                {matFiches.length === 0 ? (
                                  <>
                                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                    Prête pour vos cours
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                    {matMastered}/{matFiches.length} maîtrisée(s)
                                  </>
                                )}
                              </span>
                              <span className={`inline-flex items-center gap-1 font-semibold ${colors.accentText}`}>
                                Ouvrir
                                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                              </span>
                            </div>
                            {matFiches.length > 0 ? (
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div className={`h-full rounded-full transition-all ${colors.accentBar}`} style={{ width: `${pct}%` }} />
                              </div>
                            ) : null}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
        </div>
      )}
    </div>
  );
}
