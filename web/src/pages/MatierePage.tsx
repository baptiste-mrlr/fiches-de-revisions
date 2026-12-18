import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarClock,
  Clock,
  FileText,
  FolderOpen,
  Layers,
  LayoutGrid,
  List,
  Plus,
  Star,
} from 'lucide-react';
import type { ContentIndex, FicheStatutRevision, QcmBestScore } from '../types';
import { getMatiereColors, getMatiereIcon } from '../lib/palette';
import { getFicheFreshnessBadge } from '../components/WhatsNewPopover';

interface MatierePageProps {
  index: ContentIndex;
  getFicheStatus: (ficheId: string) => FicheStatutRevision;
  qcmScores: Record<string, QcmBestScore>;
  isAdmin: boolean;
  onOpenNewFiche: (matiereSlug: string) => void;
  favoriteFicheIds?: string[];
  examDatesByMatiere?: Record<string, string>;
}

const STATUT_LABELS: Record<FicheStatutRevision, { label: string; cls: string }> = {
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

export function MatierePage({
  index,
  getFicheStatus,
  qcmScores,
  isAdmin,
  onOpenNewFiche,
  favoriteFicheIds = [],
  examDatesByMatiere,
}: MatierePageProps) {
  const { matiereSlug } = useParams();
  const matiere = index.matieres.find((m) => m.slug === matiereSlug);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    try {
      return localStorage.getItem('revisel3_view_mode_v1') === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  const changeViewMode = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    try {
      localStorage.setItem('revisel3_view_mode_v1', mode);
    } catch {
      // Ignore storage errors
    }
  };

  if (!matiere) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-base font-semibold">Matière introuvable.</p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour au tableau de bord
        </Link>
      </div>
    );
  }

  const ue = index.ues.find((u) => u.id === matiere.ueId);
  const fiches = index.fiches.filter((f) => f.matiere === matiere.slug);
  const Icon = getMatiereIcon(matiere.icone);
  const colors = getMatiereColors(matiere.couleur);
  const examDate = examDatesByMatiere?.[matiere.slug];

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour aux UE & matières
      </Link>

      <section className={`overflow-hidden rounded-2xl border border-slate-200 p-6 shadow-xs dark:border-slate-800 ${colors.heroGradient}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${colors.iconBg}`}>
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              {ue ? <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{ue.nom}</p> : null}
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{matiere.nom}</h1>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">{matiere.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            {examDate ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                Partiel : {examDate}
              </span>
            ) : null}
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${colors.badge}`}>
              {fiches.length} fiche{fiches.length > 1 ? 's' : ''}
            </span>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => onOpenNewFiche(matiere.slug)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Nouvelle fiche
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200/90 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Attendus partiels L3 MDO
          </p>
          <ul className="mt-2 space-y-1 text-xs text-slate-700 sm:text-sm dark:text-slate-300">
            {matiere.attentesPartiel.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${colors.accentBar}`} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {fiches.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            Aucune fiche générée pour cette matière pour le moment
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
            Vos supports de cours restent dans leur dossier habituel (
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
              {matiere.dossierCours ?? matiere.dossierSources}
            </code>
            ). Demandez simplement à Antigravity de générer la fiche du chapitre souhaité.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {fiches.length} fiche{fiches.length > 1 ? 's' : ''} disponible{fiches.length > 1 ? 's' : ''}
            </p>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => changeViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                Cartes
              </button>
              <button
                type="button"
                onClick={() => changeViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  viewMode === 'list'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                Liste
              </button>
            </div>
          </div>

          <div className={viewMode === 'list' ? 'space-y-2' : 'grid gap-4'}>
          {fiches.map((fiche) => {
            const statut = STATUT_LABELS[getFicheStatus(fiche.id)];
            const best = qcmScores[fiche.id];
            const isFav = favoriteFicheIds.includes(fiche.id);
            const freshness = getFicheFreshnessBadge(fiche);

            if (viewMode === 'list') {
              return (
                <Link
                  key={fiche.id}
                  to={`/matiere/${matiere.slug}/${fiche.slug}`}
                  className={`group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 ${colors.border}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-[11px] font-semibold ${colors.accentText}`}>
                        {fiche.chapitre}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statut.cls}`}>
                        {statut.label}
                      </span>
                      {isFav ? (
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-label="Favori" />
                      ) : null}
                      {freshness === 'nouveau' ? (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Nouveau
                        </span>
                      ) : freshness === 'maj' ? (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                          MÀJ
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                      {fiche.titre}
                    </h2>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="hidden sm:inline">{fiche.duree_lecture} min</span>
                    <span className="hidden md:inline">{fiche.flashcards.length} cartes</span>
                    {best ? (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {best.bestScore}/{best.total}
                      </span>
                    ) : null}
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-500" aria-hidden="true" />
                  </div>
                </Link>
              );
            }

            return (
              <Link
                key={fiche.id}
                to={`/matiere/${matiere.slug}/${fiche.slug}`}
                className={`group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900 ${colors.border}`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-semibold ${colors.accentText}`}>
                      {fiche.chapitre}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statut.cls}`}>
                      {statut.label}
                    </span>
                    {isFav ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        Favori
                      </span>
                    ) : null}
                    {freshness === 'nouveau' ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Nouveau
                      </span>
                    ) : freshness === 'maj' ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                        Mis à jour
                      </span>
                    ) : null}
                    {isAdmin && fiche.statut === 'brouillon' ? (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        Brouillon
                      </span>
                    ) : null}
                    {isAdmin && (fiche.isOverridden || fiche.isCustom) ? (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {fiche.isCustom ? 'Créée en ligne' : 'Modifiée en ligne'}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                    {fiche.titre}
                  </h2>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {fiche.mots_cles.slice(0, 6).map((kw) => (
                      <span
                        key={kw}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {fiche.duree_lecture} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    {fiche.flashcards.length} cartes
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    {fiche.qcm.length} QCM
                  </span>
                  {best ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      {best.bestScore}/{best.total}
                    </span>
                  ) : null}
                </div>
              </Link>
            );
          })}
          </div>
        </div>
      )}
    </div>
  );
}
