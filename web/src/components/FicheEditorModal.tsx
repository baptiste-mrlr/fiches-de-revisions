import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckSquare,
  Columns2,
  Download,
  Eye,
  FileCode2,
  FileText,
  Layers,
  Link2,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Fiche, FicheResource, Flashcard, Matiere, QcmQuestion, ResourceKind } from '../types';
import { slugifyHeading } from '../lib/admonitions';
import { exportFicheToMarkdown, parseMarkdownToFicheDraft, sanitizeFicheResources } from '../lib/ficheParser';
import { RichMarkdown } from './RichMarkdown';

interface FicheEditorModalProps {
  open: boolean;
  matieres: Matiere[];
  initialFiche: Fiche | null;
  defaultMatiereSlug?: string;
  initialTab?: EditorTab;
  isStaticOrigin: boolean;
  onClose: () => void;
  onSave: (draft: {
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
    flashcards: Flashcard[];
    qcm: QcmQuestion[];
    ressources?: FicheResource[];
    body: string;
    isCustom?: boolean;
  }) => Promise<void>;
  onResetToStatic?: (ficheId: string) => Promise<void>;
  onDeleteFiche?: (ficheId: string) => Promise<void>;
}

export type EditorTab = 'infos' | 'cours' | 'flashcards' | 'qcm' | 'ressources';

const DEFAULT_BODY_TEMPLATE = `## L'essentiel en 5 points

1. **Idée clé 1** : ...
2. **Idée clé 2** : ...
3. **Idée clé 3** : ...
4. **Idée clé 4** : ...
5. **Idée clé 5** : ...

---

## 1. Première partie

:::definition Définition clé
Rédige ici la définition exacte du cours.
:::
`;

export function FicheEditorModal({
  open,
  matieres,
  initialFiche,
  defaultMatiereSlug,
  initialTab = 'infos',
  isStaticOrigin,
  onClose,
  onSave,
  onResetToStatic,
  onDeleteFiche,
}: FicheEditorModalProps) {
  const isEditing = Boolean(initialFiche);
  const [tab, setTab] = useState<EditorTab>(initialTab);
  const [viewMode, setViewMode] = useState<'edit' | 'split' | 'preview'>('split');
  const [fullscreen, setFullscreen] = useState(false);

  const [matiere, setMatiere] = useState(
    initialFiche?.matiere || defaultMatiereSlug || matieres[0]?.slug || '',
  );
  const [chapitre, setChapitre] = useState(initialFiche?.chapitre || 'Chapitre 1');
  const [titre, setTitre] = useState(initialFiche?.titre || '');
  const [slug, setSlug] = useState(initialFiche?.slug || '');
  const [slugEditedManually, setSlugEditedManually] = useState(Boolean(initialFiche));
  const [dureeLecture, setDureeLecture] = useState(initialFiche?.duree_lecture || 10);
  const [statut, setStatut] = useState<'publie' | 'brouillon'>(initialFiche?.statut || 'publie');
  const [motsClesText, setMotsClesText] = useState(
    initialFiche?.mots_cles.join(', ') || '',
  );
  const [body, setBody] = useState(initialFiche?.body || DEFAULT_BODY_TEMPLATE);
  const [flashcards, setFlashcards] = useState<Flashcard[]>(initialFiche?.flashcards || []);
  const [qcm, setQcm] = useState<QcmQuestion[]>(initialFiche?.qcm || []);
  const [ressources, setRessources] = useState<FicheResource[]>(initialFiche?.ressources || []);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const mdInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportMarkdownFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseMarkdownToFicheDraft(text, matiere || matieres[0]?.slug);
      if (!isEditing) {
        if (matieres.some((m) => m.slug === parsed.matiere)) {
          setMatiere(parsed.matiere);
        }
        setSlug(parsed.slug);
        setSlugEditedManually(true);
      }
      setTitre(parsed.titre);
      setChapitre(parsed.chapitre);
      setDureeLecture(parsed.duree_lecture);
      setStatut(parsed.statut);
      setMotsClesText(parsed.mots_cles.join(', '));
      setBody(parsed.body);
      if (parsed.flashcards.length > 0) setFlashcards(parsed.flashcards);
      if (parsed.qcm.length > 0) setQcm(parsed.qcm);
      if (parsed.ressources && parsed.ressources.length > 0) setRessources(parsed.ressources);
      setTab('cours');
    } catch (err) {
      setError((err as Error).message || 'Impossible d’importer ce fichier .md.');
    }
  };

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setError(null);
    setMatiere(initialFiche?.matiere || defaultMatiereSlug || matieres[0]?.slug || '');
    setChapitre(initialFiche?.chapitre || 'Chapitre 1');
    setTitre(initialFiche?.titre || '');
    setSlug(initialFiche?.slug || '');
    setSlugEditedManually(Boolean(initialFiche));
    setDureeLecture(initialFiche?.duree_lecture || 10);
    setStatut(initialFiche?.statut || 'publie');
    setMotsClesText(initialFiche?.mots_cles.join(', ') || '');
    setBody(initialFiche?.body || DEFAULT_BODY_TEMPLATE);
    setFlashcards(initialFiche?.flashcards ? initialFiche.flashcards.map((c) => ({ ...c })) : []);
    setQcm(
      initialFiche?.qcm
        ? initialFiche.qcm.map((q) => ({ ...q, options: [...q.options] }))
        : [],
    );
    setRessources(
      initialFiche?.ressources
        ? initialFiche.ressources.map((r) => ({ ...r }))
        : [],
    );
  }, [open, initialFiche, defaultMatiereSlug, initialTab, matieres]);

  if (!open) return null;

  const computedSlug = isEditing ? initialFiche!.slug : slug || slugifyHeading(titre) || `fiche-${Date.now()}`;
  const computedId = isEditing ? initialFiche!.id : `${matiere}-${computedSlug}`;

  const insertSnippet = (snippet: string) => {
    const el = bodyRef.current;
    if (!el) {
      setBody((prev) => `${prev}\n${snippet}`);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const next = `${body.slice(0, start)}${snippet}${body.slice(end)}`;
    setBody(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  const handleSave = async () => {
    setError(null);
    if (!titre.trim()) {
      setError('Le titre de la fiche est obligatoire.');
      setTab('infos');
      return;
    }
    if (!matiere) {
      setError('Sélectionne une matière.');
      setTab('infos');
      return;
    }
    if (!body.trim()) {
      setError('Le contenu du cours ne peut pas être vide.');
      setTab('cours');
      return;
    }

    const keywords = motsClesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await onSave({
        id: computedId,
        slug: computedSlug,
        sourcePath: initialFiche?.sourcePath,
        titre: titre.trim(),
        matiere,
        chapitre: chapitre.trim() || 'Chapitre',
        date_maj: new Date().toISOString().slice(0, 10),
        duree_lecture: Number(dureeLecture) || 10,
        mots_cles: keywords.length > 0 ? keywords : [matiere],
        statut,
        flashcards: flashcards.filter((c) => c.recto.trim() && c.verso.trim()),
        qcm: qcm.filter((q) => q.question.trim() && q.options.every((o) => o.trim())),
        ressources: sanitizeFicheResources(ressources, computedId),
        body,
        isCustom: initialFiche?.isCustom,
      });
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Erreur lors de la sauvegarde dans Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadMd = () => {
    const keywords = motsClesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const md = exportFicheToMarkdown({
      id: computedId,
      slug: computedSlug,
      sourcePath: `content/fiches/${matiere}/${computedSlug}.md`,
      titre: titre.trim() || 'Sans titre',
      matiere,
      chapitre: chapitre.trim() || 'Chapitre',
      date_maj: new Date().toISOString().slice(0, 10),
      duree_lecture: Number(dureeLecture) || 10,
      mots_cles: keywords.length > 0 ? keywords : [matiere],
      statut,
      auteurs: [],
      headings: [],
      flashcards,
      qcm,
      ressources: sanitizeFicheResources(ressources, computedId),
      body,
      searchText: '',
    });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${computedSlug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = async () => {
    if (!initialFiche || !onResetToStatic) return;
    if (!window.confirm('Restaurer cette fiche à sa version Git d’origine ? Les modifications en ligne seront supprimées.')) {
      return;
    }
    setSaving(true);
    try {
      await onResetToStatic(initialFiche.id);
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Erreur lors de la restauration.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialFiche || !onDeleteFiche) return;
    if (!window.confirm('Supprimer définitivement cette fiche du site ?')) return;
    setSaving(true);
    try {
      await onDeleteFiche(initialFiche.id);
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Erreur lors de la suppression.');
    } finally {
      setSaving(false);
    }
  };

  const addFlashcard = () => {
    setFlashcards((prev) => [
      ...prev,
      {
        id: `${computedId}-fc-${Date.now()}`,
        recto: '',
        verso: '',
        tag: 'Notion',
      },
    ]);
  };

  const moveFlashcard = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= flashcards.length) return;
    setFlashcards((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const addQuestion = () => {
    setQcm((prev) => [
      ...prev,
      {
        id: `${computedId}-q-${Date.now()}`,
        question: '',
        options: ['', '', '', ''],
        reponse_index: 0,
        explication: '',
      },
    ]);
  };

  return (
    <div
      className={`no-print fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs ${
        fullscreen ? 'p-0' : 'p-2 sm:p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fiche-editor-title"
    >
      <div
        className={`flex flex-col overflow-hidden border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 ${
          fullscreen ? 'h-dvh w-screen rounded-none' : 'h-[94dvh] w-full max-w-7xl rounded-2xl'
        }`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5 dark:border-slate-800">
          <div className="min-w-0">
            <h2 id="fiche-editor-title" className="truncate text-base font-bold text-slate-900 sm:text-lg dark:text-slate-50">
              {isEditing ? `Modifier la fiche : ${initialFiche?.titre}` : 'Créer une nouvelle fiche'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Les modifications enregistrées sont immédiatement visibles par toute la promo.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              ref={mdInputRef}
              type="file"
              accept=".md,.markdown,text/markdown,text/plain"
              onChange={(e) => void handleImportMarkdownFile(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => mdInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Upload className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
              <span className="hidden sm:inline">Importer .md</span>
            </button>
            <button
              type="button"
              onClick={() => setFullscreen((f) => !f)}
              aria-label={fullscreen ? 'Quitter le plein écran' : 'Mode plein écran'}
              title={fullscreen ? 'Quitter le plein écran' : 'Plein écran'}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              {fullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l'éditeur"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Navigation onglets */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/60">
          {(
            [
              { key: 'infos', label: 'Infos générales', Icon: FileText },
              { key: 'cours', label: 'Cours Markdown', Icon: BookOpen },
              { key: 'flashcards', label: `Flashcards (${flashcards.length})`, Icon: Layers },
              { key: 'qcm', label: `QCM (${qcm.length})`, Icon: CheckSquare },
              { key: 'ressources', label: `Ressources (${ressources.length})`, Icon: Link2 },
            ] as const
          ).map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {/* Contenu */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'infos' ? (
            <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Matière *
                </label>
                <select
                  value={matiere}
                  disabled={isEditing}
                  onChange={(e) => setMatiere(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {matieres.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.nom}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Titre complet de la fiche *
                </label>
                <input
                  type="text"
                  value={titre}
                  onChange={(e) => {
                    setTitre(e.target.value);
                    if (!isEditing && !slugEditedManually) {
                      setSlug(slugifyHeading(e.target.value));
                    }
                  }}
                  placeholder="Ex. Chapitre 4 : La négociation collective"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Chapitre / Séance
                </label>
                <input
                  type="text"
                  value={chapitre}
                  onChange={(e) => setChapitre(e.target.value)}
                  placeholder="Ex. Chapitre 1"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Slug URL {isEditing ? '(verrouillé)' : ''}
                </label>
                <input
                  type="text"
                  disabled={isEditing}
                  value={computedSlug}
                  onChange={(e) => {
                    setSlugEditedManually(true);
                    setSlug(slugifyHeading(e.target.value));
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Durée de lecture (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={dureeLecture}
                  onChange={(e) => setDureeLecture(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Visibilité
                </label>
                <select
                  value={statut}
                  onChange={(e) => setStatut(e.target.value as 'publie' | 'brouillon')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="publie">Publiée (visible par toute la promo)</option>
                  <option value="brouillon">Brouillon (visible par l’Admin uniquement)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mots-clés (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={motsClesText}
                  onChange={(e) => setMotsClesText(e.target.value)}
                  placeholder="Design Thinking, Double Diamant, MVP"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          ) : null}

          {tab === 'cours' ? (
            <div className="flex h-full flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '+ Définition', snippet: '\n:::definition Titre\nDéfinition exacte.\n:::\n' },
                    { label: '+ Formule', snippet: '\n:::formule Nom de la formule\n$$Formule$$\n\n- Variable : unité\n:::\n' },
                    { label: '+ Vigilance', snippet: '\n:::vigilance Piège partiel\nPoint de vigilance.\n:::\n' },
                    { label: '+ Exemple', snippet: '\n:::exemple Cas pratique\nIllustration.\n:::\n' },
                    { label: '+ Auteur', snippet: '\n:::auteur Auteur / Arrêt\nApport clé.\n:::\n' },
                    {
                      label: '+ Tableau',
                      snippet: '\n| Notion | Détail |\n| :--- | :--- |\n| Élément 1 | Description |\n',
                    },
                    {
                      label: '+ Mermaid',
                      snippet: '\n```mermaid\nflowchart LR\n  A["Étape 1"] --> B["Étape 2"]\n```\n',
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => insertSnippet(item.snippet)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-950">
                  <button
                    type="button"
                    onClick={() => setViewMode('edit')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'edit'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Édition
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('split')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'split'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Split Live
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'preview'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Aperçu
                  </button>
                </div>
              </div>

              <div className={`grid flex-1 gap-4 min-h-0 ${viewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
                {viewMode !== 'preview' ? (
                  <textarea
                    ref={bodyRef}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="min-h-[380px] h-full w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                ) : null}
                {viewMode !== 'edit' ? (
                  <div className="min-h-[380px] max-h-[65vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950">
                    <RichMarkdown markdown={body} />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {tab === 'flashcards' ? (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Les formules LaTeX <code className="font-mono">$...$</code> sont prises en charge sur le recto et le verso.
                </p>
                <button
                  type="button"
                  onClick={addFlashcard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Ajouter une flashcard
                </button>
              </div>

              {flashcards.map((fc, idx) => (
                <div
                  key={fc.id || idx}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Carte #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveFlashcard(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                        title="Monter"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFlashcard(idx, 1)}
                        disabled={idx === flashcards.length - 1}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                        title="Descendre"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFlashcards((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60"
                        title="Supprimer cette carte"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">Tag</label>
                      <input
                        type="text"
                        value={fc.tag}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFlashcards((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, tag: val } : c)),
                          );
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">Recto (Question)</label>
                      <textarea
                        rows={2}
                        value={fc.recto}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFlashcards((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, recto: val } : c)),
                          );
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-500">Verso (Réponse)</label>
                      <textarea
                        rows={2}
                        value={fc.verso}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFlashcards((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, verso: val } : c)),
                          );
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {tab === 'qcm' ? (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Sélectionne le bouton radio correspondant à la bonne réponse pour chaque question.
                </p>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Ajouter un QCM
                </button>
              </div>

              {qcm.map((q, qIdx) => (
                <div
                  key={q.id || qIdx}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Question #{qIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQcm((prev) => prev.filter((_, i) => i !== qIdx))}
                      className="rounded p-1 text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60"
                      title="Supprimer cette question"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">Énoncé</label>
                    <textarea
                      rows={2}
                      value={q.question}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQcm((prev) =>
                          prev.map((item, i) => (i === qIdx ? { ...item, question: val } : item)),
                        );
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-[11px] font-semibold text-slate-500">
                      Propositions (coche la bonne réponse)
                    </span>
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`q-correct-${qIdx}`}
                          checked={q.reponse_index === optIdx}
                          onChange={() =>
                            setQcm((prev) =>
                              prev.map((item, i) =>
                                i === qIdx ? { ...item, reponse_index: optIdx } : item,
                              ),
                            )
                          }
                        />
                        <span className="w-4 text-xs font-bold text-slate-500">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQcm((prev) =>
                              prev.map((item, i) =>
                                i === qIdx
                                  ? {
                                      ...item,
                                      options: item.options.map((o, oi) => (oi === optIdx ? val : o)),
                                    }
                                  : item,
                              ),
                            );
                          }}
                          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-500">Explication</label>
                    <textarea
                      rows={2}
                      value={q.explication}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQcm((prev) =>
                          prev.map((item, i) => (i === qIdx ? { ...item, explication: val } : item)),
                        );
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {tab === 'ressources' ? (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Attache des liens externes utiles (Moodle, Drive, vidéos YouTube, annales, articles). Seules les adresses <code className="font-mono">https://</code> ou <code className="font-mono">http://</code> sont acceptées.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setRessources((prev) => [
                      ...prev,
                      {
                        id: `${computedId}-res-${Date.now()}`,
                        titre: '',
                        url: 'https://',
                        type: 'moodle',
                        description: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Ajouter un lien
                </button>
              </div>

              {ressources.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-400">
                  Aucun lien externe attaché à cette fiche pour le moment.
                </div>
              ) : (
                ressources.map((res, rIdx) => (
                  <div
                    key={res.id || rIdx}
                    className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Ressource #{rIdx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRessources((prev) => prev.filter((_, i) => i !== rIdx))}
                        className="rounded p-1 text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60"
                        title="Supprimer cette ressource"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">Type</label>
                        <select
                          value={res.type}
                          onChange={(e) => {
                            const val = e.target.value as ResourceKind;
                            setRessources((prev) =>
                              prev.map((item, i) => (i === rIdx ? { ...item, type: val } : item)),
                            );
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="moodle">Moodle / IAE</option>
                          <option value="drive">Google Drive / PDF</option>
                          <option value="video">Vidéo / YouTube</option>
                          <option value="annale">Annale / Sujet</option>
                          <option value="article">Article / Site officiel</option>
                          <option value="autre">Autre lien</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">Titre du lien *</label>
                        <input
                          type="text"
                          value={res.titre}
                          placeholder="Ex. Diaporama officiel du cours sur Moodle"
                          onChange={(e) => {
                            const val = e.target.value;
                            setRessources((prev) =>
                              prev.map((item, i) => (i === rIdx ? { ...item, titre: val } : item)),
                            );
                          }}
                          className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">URL (https://...) *</label>
                        <input
                          type="url"
                          value={res.url}
                          placeholder="https://..."
                          onChange={(e) => {
                            const val = e.target.value;
                            setRessources((prev) =>
                              prev.map((item, i) => (i === rIdx ? { ...item, url: val } : item)),
                            );
                          }}
                          className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Description courte (optionnel)
                        </label>
                        <input
                          type="text"
                          value={res.description || ''}
                          placeholder="Ex. À revoir en priorité pour le cas pratique"
                          onChange={(e) => {
                            const val = e.target.value;
                            setRessources((prev) =>
                              prev.map((item, i) => (i === rIdx ? { ...item, description: val } : item)),
                            );
                          }}
                          className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/80">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMd}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Exporter .md
            </button>
            {isEditing && initialFiche?.isOverridden && isStaticOrigin && onResetToStatic ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restaurer version Git
              </button>
            ) : null}
            {isEditing && onDeleteFiche ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Supprimer
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {error ? (
              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</span>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              {saving ? 'Publication…' : 'Enregistrer et publier'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
