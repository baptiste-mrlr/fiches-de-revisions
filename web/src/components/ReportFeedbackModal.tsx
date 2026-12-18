import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Flag, LogIn, Send, X } from 'lucide-react';
import type { FeedbackCategory, Fiche } from '../types';
import { useAuth } from '../lib/auth';
import { submitFicheFeedback } from '../lib/feedback';

interface ReportFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  fiche: Fiche;
  onOpenAuth: () => void;
}

const CATEGORIES: Array<{ id: FeedbackCategory; label: string; desc: string }> = [
  { id: 'erreur', label: 'Erreur', desc: 'Formule, date ou notion fausse' },
  { id: 'imprecision', label: 'Imprécision', desc: 'Passage flou ou incomplet' },
  { id: 'suggestion', label: 'Suggestion', desc: 'Idée d’exemple, QCM ou schéma' },
  { id: 'question', label: 'Question', desc: 'Besoin d’une clarification' },
];

export function ReportFeedbackModal({
  open,
  onClose,
  fiche,
  onOpenAuth,
}: ReportFeedbackModalProps) {
  const { user } = useAuth();
  const [category, setCategory] = useState<FeedbackCategory>('erreur');
  const [section, setSection] = useState<string>('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSent(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    if (message.trim().length < 3) {
      setError('Merci de décrire le point à remonter (au moins 3 caractères).');
      return;
    }

    setSubmitting(true);
    try {
      await submitFicheFeedback({
        fiche,
        section: section || undefined,
        category,
        message,
        user,
      });
      setSent(true);
      setMessage('');
      setSection('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible d’envoyer ce retour pour le moment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const h2Headings = fiche.headings.filter((h) => h.level === 2);

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[75] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Signaler une erreur ou envoyer un retour"
    >
      <div
        className="fixed inset-0 z-[70] bg-slate-950/50 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }}
      />
      <div className="animate-fade-slide-up relative z-[75] w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <Flag className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Signaler ou suggérer
              </h2>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {fiche.titre}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!user ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
              Connecte-toi pour envoyer un retour directement dans la boîte de réception de l’équipe.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Se connecter
            </button>
          </div>
        ) : sent ? (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center dark:border-emerald-800/60 dark:bg-emerald-950/30">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
              Merci ! Ton retour a bien été envoyé.
            </p>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
              Il est désormais visible dans la boîte de réception d’administration pour correction.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 inline-flex items-center rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Retour à la fiche
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            <div>
              <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Type de retour
              </span>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      category === cat.id
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold">{cat.label}</p>
                    <p className="text-[11px] opacity-75">{cat.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {h2Headings.length > 0 ? (
              <div>
                <label
                  htmlFor="feedback-section-select"
                  className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Section concernée (optionnel)
                </label>
                <select
                  id="feedback-section-select"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">Toute la fiche</option>
                  {h2Headings.map((h) => (
                    <option key={h.id} value={h.text}>
                      {h.text}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="feedback-message"
                className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Détail du message
              </label>
              <textarea
                id="feedback-message"
                rows={4}
                required
                minLength={3}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ex. : Dans la formule de la VAN, il manque le signe moins devant l'investissement initial..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <p className="mt-1 text-right text-[10px] text-slate-400">
                {message.length}/1500
              </p>
            </div>

            {error ? (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {submitting ? 'Envoi…' : 'Envoyer le retour'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
