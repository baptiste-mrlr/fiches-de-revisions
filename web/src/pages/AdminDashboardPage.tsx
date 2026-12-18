import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  CopyPlus,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Layers,
  Lock,
  MessageSquareText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ContentIndex, FeedbackCategory, Fiche } from '../types';
import { useAuth } from '../lib/auth';
import { exportFicheToMarkdown, parseMarkdownToFicheDraft } from '../lib/ficheParser';
import { useAdminFeedbackInbox } from '../lib/feedback';
import { getMatiereColors } from '../lib/palette';
import type { EditorTab } from '../components/FicheEditorModal';

const FEEDBACK_CAT_META: Record<FeedbackCategory, { label: string; cls: string }> = {
  erreur: {
    label: 'Erreur',
    cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
  imprecision: {
    label: 'Imprécision',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  suggestion: {
    label: 'Suggestion',
    cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  question: {
    label: 'Question',
    cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
};

interface AdminDashboardPageProps {
  index: ContentIndex;
  staticIds: Set<string>;
  onOpenAuth: () => void;
  onOpenNewFiche: (matiereSlug?: string) => void;
  onEditFiche: (fiche: Fiche, initialTab?: EditorTab) => void;
  onSaveFicheOverride: (draft: {
    id: string;
    slug: string;
    sourcePath?: string;
    titre: string;
    matiere: string;
    chapitre: string;
    date_maj?: string;
    duree_lecture: number;
    mots_cles: string[];
    statut: 'publie' | 'brouillon';
    flashcards: Fiche['flashcards'];
    qcm: Fiche['qcm'];
    ressources?: Fiche['ressources'];
    body: string;
    isCustom?: boolean;
  }) => Promise<void>;
  onResetToStatic: (ficheId: string) => Promise<void>;
  onDeleteFiche: (ficheId: string) => Promise<void>;
  onOpenAdminEmails: () => void;
}

export function AdminDashboardPage({
  index,
  staticIds,
  onOpenAuth,
  onOpenNewFiche,
  onEditFiche,
  onSaveFicheOverride,
  onResetToStatic,
  onDeleteFiche,
  onOpenAdminEmails,
}: AdminDashboardPageProps) {
  const { isAdmin, isPrimaryAdmin, adminEmails } = useAuth();
  const [adminTab, setAdminTab] = useState<'fiches' | 'feedback'>('fiches');
  const [fbFilter, setFbFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const [adminNoteDrafts, setAdminNoteDrafts] = useState<Record<string, string>>({});
  const {
    reports: feedbackReports,
    openCount: openFeedbackCount,
    loading: feedbackLoading,
    error: feedbackInboxError,
    markResolved: markFeedbackResolved,
    reopenReport: reopenFeedbackReport,
    deleteReport: deleteFeedbackReport,
  } = useAdminFeedbackInbox(isAdmin);
  const [query, setQuery] = useState('');
  const [matiereFilter, setMatiereFilter] = useState('all');
  const [statutFilter, setStatutFilter] = useState<'all' | 'publie' | 'brouillon'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'static' | 'overridden' | 'custom'>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const importMdInputRef = useRef<HTMLInputElement | null>(null);

  const matiereBySlug = useMemo(
    () => new Map(index.matieres.map((m) => [m.slug, m])),
    [index.matieres],
  );

  const adminStats = useMemo(() => {
    let publiees = 0;
    let brouillons = 0;
    let overridden = 0;
    let custom = 0;
    let totalCards = 0;
    let totalQcm = 0;
    for (const f of index.fiches) {
      if (f.statut === 'publie') publiees += 1;
      else brouillons += 1;
      if (f.isOverridden) overridden += 1;
      if (f.isCustom) custom += 1;
      totalCards += f.flashcards.length;
      totalQcm += f.qcm.length;
    }
    return {
      total: index.fiches.length,
      publiees,
      brouillons,
      overridden,
      custom,
      totalCards,
      totalQcm,
    };
  }, [index.fiches]);

  const filteredFiches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return index.fiches.filter((f) => {
      if (matiereFilter !== 'all' && f.matiere !== matiereFilter) return false;
      if (statutFilter !== 'all' && f.statut !== statutFilter) return false;
      if (originFilter === 'static' && (f.isOverridden || f.isCustom)) return false;
      if (originFilter === 'overridden' && !f.isOverridden) return false;
      if (originFilter === 'custom' && !f.isCustom) return false;
      if (q && !f.titre.toLowerCase().includes(q) && !f.chapitre.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [index.fiches, query, matiereFilter, statutFilter, originFilter]);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-slate-50">
          Accès réservé à l’administration
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Connecte-toi avec un compte administrateur vérifié pour gérer les fiches, les brouillons et la publication en ligne.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Se connecter
          </button>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Retour à l’accueil
          </Link>
        </div>
      </div>
    );
  }

  const handleImportMdDirect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    try {
      const raw = await file.text();
      const draft = parseMarkdownToFicheDraft(raw, index.matieres[0]?.slug);
      await onSaveFicheOverride({
        id: draft.id,
        slug: draft.slug,
        sourcePath: draft.sourcePath,
        titre: draft.titre,
        matiere: draft.matiere,
        chapitre: draft.chapitre,
        date_maj: draft.date_maj,
        duree_lecture: draft.duree_lecture,
        mots_cles: draft.mots_cles,
        statut: draft.statut,
        flashcards: draft.flashcards,
        qcm: draft.qcm,
        ressources: draft.ressources,
        body: draft.body,
        isCustom: !staticIds.has(draft.id),
      });
      setFeedback({
        type: 'ok',
        text: `Fiche « ${draft.titre} » importée et publiée dans Firestore (${draft.flashcards.length} flashcards, ${draft.qcm.length} QCM).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: (err as Error).message || 'Erreur lors de l’importation du fichier .md.',
      });
    }
  };

  const handleToggleStatut = async (fiche: Fiche) => {
    setBusyId(fiche.id);
    setFeedback(null);
    const nextStatut = fiche.statut === 'publie' ? 'brouillon' : 'publie';
    try {
      await onSaveFicheOverride({
        id: fiche.id,
        slug: fiche.slug,
        sourcePath: fiche.sourcePath,
        titre: fiche.titre,
        matiere: fiche.matiere,
        chapitre: fiche.chapitre,
        date_maj: fiche.date_maj,
        duree_lecture: fiche.duree_lecture,
        mots_cles: fiche.mots_cles,
        statut: nextStatut,
        flashcards: fiche.flashcards,
        qcm: fiche.qcm,
        ressources: fiche.ressources,
        body: fiche.body,
        isCustom: fiche.isCustom,
      });
      setFeedback({
        type: 'ok',
        text: `« ${fiche.titre} » passée en ${nextStatut === 'publie' ? 'Publiée' : 'Brouillon'}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message || 'Action impossible.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (fiche: Fiche) => {
    setBusyId(fiche.id);
    setFeedback(null);
    const suffix = Date.now().toString(36).slice(-4);
    const newSlug = `${fiche.slug}-copie-${suffix}`;
    const newId = `${fiche.matiere}-${newSlug}`;
    try {
      await onSaveFicheOverride({
        id: newId,
        slug: newSlug,
        titre: `${fiche.titre} (copie)`,
        matiere: fiche.matiere,
        chapitre: fiche.chapitre,
        date_maj: new Date().toISOString().slice(0, 10),
        duree_lecture: fiche.duree_lecture,
        mots_cles: fiche.mots_cles,
        statut: 'brouillon',
        flashcards: fiche.flashcards.map((c, idx) => ({ ...c, id: `${newId}-fc-${idx + 1}` })),
        qcm: fiche.qcm.map((q, idx) => ({ ...q, id: `${newId}-q-${idx + 1}` })),
        ressources: fiche.ressources?.map((r, idx) => ({ ...r, id: `${newId}-res-${idx + 1}` })),
        body: fiche.body,
        isCustom: true,
      });
      setFeedback({
        type: 'ok',
        text: `Copie créée en brouillon : « ${fiche.titre} (copie) ».`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message || 'Erreur lors de la duplication.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportMd = (fiche: Fiche) => {
    const md = exportFicheToMarkdown(fiche);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fiche.slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400">
          Tableau de bord
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Administration
        </span>
      </div>

      {/* Header & Main Actions */}
      <section className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-white p-5 sm:p-7 shadow-xs dark:border-indigo-900/60 dark:from-indigo-950/35 dark:via-slate-900 dark:to-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Back-office ReviseL3-MDO
            </span>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              Gestion des fiches &amp; publication Cloud
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Crée, importe, publie ou modifie les fiches de cours en direct sans attendre de rebuild Git.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              ref={importMdInputRef}
              type="file"
              accept=".md,.markdown,text/markdown,text/plain"
              onChange={(e) => void handleImportMdDirect(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => onOpenNewFiche()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouvelle fiche
            </button>
            <button
              type="button"
              onClick={() => importMdInputRef.current?.click()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Upload className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              Importer un .md
            </button>
            {isPrimaryAdmin ? (
              <button
                type="button"
                onClick={onOpenAdminEmails}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                Accès Admin ({adminEmails.length + 1})
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500 uppercase dark:text-slate-400">Fiches</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            {adminStats.total}
          </p>
          <p className="text-[11px] text-slate-500">
            {adminStats.publiees} publiées · {adminStats.brouillons} brouillon(s)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500 uppercase dark:text-slate-400">Sync Cloud</p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {adminStats.overridden + adminStats.custom}
          </p>
          <p className="text-[11px] text-slate-500">
            {adminStats.overridden} surchargées · {adminStats.custom} créées
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500 uppercase dark:text-slate-400">Flashcards</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            {adminStats.totalCards}
          </p>
          <p className="text-[11px] text-slate-500">Cartes actives sur le site</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold text-slate-500 uppercase dark:text-slate-400">QCM</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-slate-50">
            {adminStats.totalQcm}
          </p>
          <p className="text-[11px] text-slate-500">Questions d’entraînement</p>
        </div>
      </div>

      {feedback ? (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Onglets Admin : Catalogue vs Retours étudiants */}
      <div
        role="tablist"
        aria-label="Sections d'administration"
        className="inline-flex w-full sm:w-auto gap-1 rounded-2xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'fiches'}
          onClick={() => setAdminTab('fiches')}
          className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            adminTab === 'fiches'
              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Catalogue ({adminStats.total})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'feedback'}
          onClick={() => setAdminTab('feedback')}
          className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            adminTab === 'feedback'
              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
          Retours étudiants
          {openFeedbackCount > 0 ? (
            <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {openFeedbackCount}
            </span>
          ) : null}
        </button>
      </div>

      {adminTab === 'feedback' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'open', label: `Ouverts (${openFeedbackCount})` },
                  {
                    id: 'resolved',
                    label: `Résolus (${feedbackReports.length - openFeedbackCount})`,
                  },
                  { id: 'all', label: `Tous (${feedbackReports.length})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFbFilter(opt.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    fbFilter === opt.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Temps réel Firestore · collection <code>fiche_feedback</code>
            </p>
          </div>

          {feedbackInboxError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {feedbackInboxError}
            </div>
          ) : feedbackLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Chargement des retours étudiants…
            </div>
          ) : (() => {
            const visibleReports = feedbackReports.filter((r) =>
              fbFilter === 'all' ? true : r.status === fbFilter,
            );
            if (visibleReports.length === 0) {
              return (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                  <Flag className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
                  <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                    Aucun retour dans cette vue
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Les signalements envoyés depuis les fiches apparaîtront ici instantanément.
                  </p>
                </div>
              );
            }
            return (
              <div className="space-y-3">
                {visibleReports.map((report) => {
                  const cat = FEEDBACK_CAT_META[report.category] ?? FEEDBACK_CAT_META.erreur;
                  const targetFiche = index.fiches.find((f) => f.id === report.ficheId);
                  const mat = matiereBySlug.get(report.matiere);
                  const mColors = getMatiereColors(mat?.couleur ?? 'indigo');
                  const noteDraft = adminNoteDrafts[report.id] ?? report.adminNote ?? '';
                  const dateLabel = report.createdAt
                    ? new Date(report.createdAt).toLocaleString('fr-FR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                    : '';

                  return (
                    <article
                      key={report.id}
                      className={`rounded-2xl border p-4 sm:p-5 shadow-2xs ${
                        report.status === 'open'
                          ? 'border-amber-200 bg-white dark:border-amber-900/60 dark:bg-slate-900'
                          : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60'
                      }`}
                    >
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${cat.cls}`}>
                              {cat.label}
                            </span>
                            <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${mColors.badge}`}>
                              {mat?.nomCourt ?? report.matiere}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                report.status === 'open'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                              }`}
                            >
                              {report.status === 'open' ? 'Ouvert' : 'Résolu'}
                            </span>
                            <span className="text-[11px] text-slate-400">{dateLabel}</span>
                          </div>

                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {report.ficheTitre}
                              {report.section ? (
                                <span className="font-normal text-slate-500 dark:text-slate-400">
                                  {' '}
                                  · {report.section}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Par {report.authorName || report.authorEmail || 'Étudiant'}
                              {report.authorEmail && report.authorName ? ` (${report.authorEmail})` : ''}
                            </p>
                          </div>

                          <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 dark:bg-slate-950/60 dark:text-slate-200">
                            {report.message}
                          </p>

                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <input
                              type="text"
                              value={noteDraft}
                              onChange={(e) =>
                                setAdminNoteDrafts((prev) => ({
                                  ...prev,
                                  [report.id]: e.target.value,
                                }))
                              }
                              placeholder="Note de résolution (optionnel)…"
                              className="min-h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {targetFiche ? (
                            <>
                              <Link
                                to={`/matiere/${targetFiche.matiere}/${targetFiche.slug}`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                Voir
                              </Link>
                              <button
                                type="button"
                                onClick={() => onEditFiche(targetFiche, 'cours')}
                                className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Éditer
                              </button>
                            </>
                          ) : null}

                          {report.status === 'open' ? (
                            <button
                              type="button"
                              onClick={() => void markFeedbackResolved(report.id, noteDraft)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Résoudre
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void reopenFeedbackReport(report.id)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              Rouvrir
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              if (!window.confirm('Supprimer définitivement ce retour ?')) return;
                              void deleteFeedbackReport(report.id);
                            }}
                            title="Supprimer ce retour"
                            className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })()}
        </div>
      ) : (
        <>
          {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-0">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer par titre ou chapitre…"
            className="min-h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <select
          value={matiereFilter}
          onChange={(e) => setMatiereFilter(e.target.value)}
          aria-label="Filtrer par matière"
          className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="all">Toutes les matières</option>
          {index.matieres.map((m) => (
            <option key={m.slug} value={m.slug}>
              {m.nomCourt}
            </option>
          ))}
        </select>

        <select
          value={statutFilter}
          onChange={(e) => setStatutFilter(e.target.value as 'all' | 'publie' | 'brouillon')}
          aria-label="Filtrer par visibilité"
          className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="all">Tous les statuts</option>
          <option value="publie">Publiées uniquement</option>
          <option value="brouillon">Brouillons uniquement</option>
        </select>

        <select
          value={originFilter}
          onChange={(e) =>
            setOriginFilter(e.target.value as 'all' | 'static' | 'overridden' | 'custom')
          }
          aria-label="Filtrer par origine"
          className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        >
          <option value="all">Toutes origines</option>
          <option value="static">Git d’origine uniquement</option>
          <option value="overridden">Modifiées en ligne</option>
          <option value="custom">Créées en ligne</option>
        </select>
      </div>

      {/* Fiches Management List */}
      <div className="space-y-3">
        {filteredFiches.map((fiche) => {
          const mat = matiereBySlug.get(fiche.matiere);
          const colors = getMatiereColors(mat?.couleur ?? 'indigo');
          const isBusy = busyId === fiche.id;
          const isStaticOrigin = staticIds.has(fiche.id);

          return (
            <div
              key={fiche.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${colors.badge}`}>
                    {mat?.nomCourt ?? fiche.matiere}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      fiche.statut === 'publie'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {fiche.statut === 'publie' ? 'Publiée' : 'Brouillon'}
                  </span>
                  {fiche.isCustom ? (
                    <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      Créée Cloud
                    </span>
                  ) : fiche.isOverridden ? (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      Modifiée Cloud
                    </span>
                  ) : (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      Statique Git
                    </span>
                  )}
                </div>

                <h2 className="truncate text-base font-bold text-slate-900 dark:text-slate-50">
                  {fiche.titre}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>{fiche.chapitre}</span>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    {fiche.flashcards.length} flashcards
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    {fiche.qcm.length} QCM
                  </span>
                  <span>MÀJ : {fiche.date_maj}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <Link
                  to={`/matiere/${fiche.matiere}/${fiche.slug}`}
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Voir
                </Link>

                <button
                  type="button"
                  onClick={() => onEditFiche(fiche, 'cours')}
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Éditer
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleToggleStatut(fiche)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {fiche.statut === 'publie' ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Brouillon
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                      Publier
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDuplicate(fiche)}
                  title="Dupliquer cette fiche"
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Dupliquer
                </button>

                <button
                  type="button"
                  onClick={() => handleExportMd(fiche)}
                  title="Télécharger en .md"
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  .md
                </button>

                {fiche.isOverridden && isStaticOrigin ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      if (!window.confirm('Restaurer cette fiche à sa version Git d’origine ?')) return;
                      void onResetToStatic(fiche.id);
                    }}
                    title="Restaurer version Git"
                    className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (!window.confirm(`Supprimer définitivement « ${fiche.titre} » ?`)) return;
                    void onDeleteFiche(fiche.id);
                  }}
                  title="Supprimer"
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}
