import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  Highlighter,
  LogIn,
  Pencil,
  Save,
  Trash2,
} from 'lucide-react';
import type { HighlightColor, PersonalFicheNote } from '../types';
import { RichMarkdown } from './RichMarkdown';

interface PersonalNotesPanelProps {
  note: PersonalFicheNote;
  isSignedIn: boolean;
  savingState: 'idle' | 'saving' | 'saved' | 'error';
  onUpdateContent: (content: string, immediate?: boolean) => void;
  onUpdateHighlightComment: (id: string, comment: string) => void;
  onRemoveHighlight: (id: string) => void;
  onOpenAuth: () => void;
}

const HIGHLIGHT_STYLES: Record<HighlightColor, { label: string; box: string; dot: string }> = {
  yellow: {
    label: 'À retenir',
    box: 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30',
    dot: 'bg-amber-400',
  },
  emerald: {
    label: 'Maîtrisé / Exemple',
    box: 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30',
    dot: 'bg-emerald-500',
  },
  rose: {
    label: 'Piège / Difficile',
    box: 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30',
    dot: 'bg-rose-500',
  },
  indigo: {
    label: 'Définition / Auteur',
    box: 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/30',
    dot: 'bg-indigo-500',
  },
};

export function PersonalNotesPanel({
  note,
  isSignedIn,
  savingState,
  onUpdateContent,
  onUpdateHighlightComment,
  onRemoveHighlight,
  onOpenAuth,
}: PersonalNotesPanelProps) {
  const [previewMode, setPreviewMode] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  return (
    <div className="space-y-6">
      {!isSignedIn ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>
              <strong>Mode local uniquement :</strong> tes notes et passages surlignés sont enregistrés sur cet appareil. Connecte-toi pour les retrouver sur ton téléphone et ton PC.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Se connecter
          </button>
        </div>
      ) : null}

      {/* Section 1 : Passages surlignés dans le cours */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-50">
            <Highlighter className="h-4 w-4 text-amber-500" aria-hidden="true" />
            Passages clés surlignés ({note.highlights.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Astuce : sélectionne n’importe quel texte dans l’onglet « Fiche de cours » pour le surligner.
          </span>
        </div>

        {note.highlights.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Aucun passage surligné pour le moment sur cette fiche.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {note.highlights.map((hl) => {
              const st = HIGHLIGHT_STYLES[hl.color] ?? HIGHLIGHT_STYLES.yellow;
              const isEditing = editingCommentId === hl.id;
              return (
                <div key={hl.id} className={`rounded-xl border p-3.5 ${st.box}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                      <blockquote className="text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                        « {hl.text} »
                      </blockquote>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommentId(isEditing ? null : hl.id);
                          setCommentDraft(hl.comment ?? '');
                        }}
                        title="Ajouter / modifier une remarque"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveHighlight(hl.id)}
                        title="Supprimer ce surlignage"
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {hl.comment && !isEditing ? (
                    <p className="mt-2 border-t border-black/10 pt-2 text-xs text-slate-700 dark:border-white/10 dark:text-slate-300">
                      <strong>Note :</strong> {hl.comment}
                    </p>
                  ) : null}

                  {isEditing ? (
                    <div className="mt-2.5 flex gap-2">
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Votre remarque sur ce passage…"
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateHighlightComment(hl.id, commentDraft);
                          setEditingCommentId(null);
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        OK
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2 : Bloc-notes personnel Markdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Mon bloc-notes personnel
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Privé : seul ton compte voit ces notes. Syntaxe Markdown et formules LaTeX (<code className="font-mono">$...$</code>) acceptées.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              {savingState === 'saving' ? (
                <>Enregistrement…</>
              ) : savingState === 'error' ? (
                <span className="text-rose-600 dark:text-rose-400">Erreur de synchro</span>
              ) : savingState === 'saved' ? (
                <>
                  {isSignedIn ? (
                    <Cloud className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  )}
                  Enregistré
                </>
              ) : null}
            </span>

            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {previewMode ? (
                <>
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Écrire
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Aperçu
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onUpdateContent(note.content, true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Sauvegarder
            </button>
          </div>
        </div>

        {previewMode ? (
          <div className="min-h-[240px] rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            {note.content.trim() ? (
              <RichMarkdown markdown={note.content} />
            ) : (
              <p className="text-xs italic text-slate-400">Aucune note rédigée pour le moment.</p>
            )}
          </div>
        ) : (
          <textarea
            value={note.content}
            onChange={(e) => onUpdateContent(e.target.value, false)}
            rows={10}
            placeholder="Ajoute ici tes propres exemples de TD, remarques du prof, questions à revoir avant le partiel…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        )}
      </section>
    </div>
  );
}
