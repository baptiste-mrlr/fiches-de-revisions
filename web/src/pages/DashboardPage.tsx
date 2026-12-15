import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  Download,
  FileText,
  LogIn,
  Plus,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { ContentIndex, FicheStatutRevision } from '../types';
import type { SyncState } from '../lib/storage';
import { getMatiereColors, getMatiereIcon } from '../lib/palette';

interface DashboardPageProps {
  index: ContentIndex;
  getFicheStatus: (ficheId: string) => FicheStatutRevision;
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

export function DashboardPage({
  index,
  getFicheStatus,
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

  const totalFiches = index.fiches.length;
  const masteredFiches = index.fiches.filter((f) => getFicheStatus(f.id) === 'maitrisee').length;
  const inProgressFiches = index.fiches.filter((f) => getFicheStatus(f.id) === 'en_cours').length;
  const globalPercent = totalFiches > 0 ? Math.round((masteredFiches / totalFiches) * 100) : 0;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await onImportProgress(file);
    setImportFeedback(res);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Bannière mobile d'installation PWA (masquée si déjà installée ou fermée) */}
      {showInstallBanner ? (
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white p-4 shadow-xs sm:hidden dark:border-indigo-900/70 dark:from-indigo-950/50 dark:to-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-50">
                Installer ReviseL3 MDO sur mobile
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Accès rapide en plein écran &amp; hors-ligne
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

      {/* Hero / Progression globale */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {index.projet.formation} · {index.projet.etablissement}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              Tableau de bord de révision
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Accédez à vos fiches par UE et matière, entraînez-vous avec les flashcards et QCM de niveau partiel, prenez des notes privées et exportez chaque fiche au format PDF A4.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isSignedIn ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  {syncState === 'synced'
                    ? 'Compte connecté · Progression et notes synchronisées'
                    : syncState === 'error'
                      ? 'Erreur de synchronisation cloud'
                      : 'Synchronisation en cours…'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Créer un compte / Se connecter pour synchroniser PC &amp; mobile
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

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:min-w-[290px] dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Maîtrise globale
              </span>
              <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{globalPercent} %</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                style={{ width: `${globalPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>{masteredFiches} maîtrisée(s)</span>
              <span>{inProgressFiches} en cours</span>
              <span>{totalFiches} fiche(s)</span>
            </div>

            <div className="mt-1 flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={onExportProgress}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Exporter JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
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

      {/* Groupes par UE */}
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
                        className={`group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${colors.border}`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors.iconBg}`}>
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${colors.badge}`}>
                              <FileText className="h-3 w-3" aria-hidden="true" />
                              {matFiches.length} fiche{matFiches.length > 1 ? 's' : ''}
                            </span>
                          </div>

                          <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-slate-50 dark:group-hover:text-indigo-400">
                            {matiere.nom}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {matiere.description}
                          </p>
                        </div>

                        <div className="mt-5 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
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
                            <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                              Ouvrir
                              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                            </span>
                          </div>
                          {matFiches.length > 0 ? (
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div className={`h-full rounded-full ${colors.accentBar}`} style={{ width: `${pct}%` }} />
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
    </div>
  );
}
