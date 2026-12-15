import { useEffect, useState } from 'react';
import { Plus, Shield, Trash2, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { PRIMARY_ADMIN_EMAIL } from '../lib/firebase';

interface AdminEmailsModalProps {
  open: boolean;
  onClose: () => void;
}

export function AdminEmailsModal({ open, onClose }: AdminEmailsModalProps) {
  const { adminEmails, updateAdminEmails } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAdd = async () => {
    const clean = newEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@')) {
      setError('Saisis une adresse e-mail valide.');
      return;
    }
    if (clean === PRIMARY_ADMIN_EMAIL) {
      setError('Cette adresse est déjà l’administrateur principal.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateAdminEmails([...adminEmails, clean]);
      setNewEmail('');
    } catch (err) {
      setError((err as Error).message || 'Impossible de mettre à jour la liste.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (target: string) => {
    setSaving(true);
    setError(null);
    try {
      await updateAdminEmails(adminEmails.filter((e) => e !== target));
    } catch (err) {
      setError((err as Error).message || 'Impossible de supprimer cette adresse.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-emails-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-x-hidden overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2">
            <Shield className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 id="admin-emails-title" className="truncate text-base font-bold text-slate-900 dark:text-slate-50">
              Gestion des accès Admin
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5 text-sm">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Ajoute ici ton adresse Google (ex. <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">@gmail.com</code>) si tu veux pouvoir te connecter en 1 clic avec Google et disposer des droits d’édition des fiches.
          </p>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/40">
            <span className="font-semibold text-indigo-700 dark:text-indigo-300">Admin principal :</span>{' '}
            <span className="break-all text-slate-700 dark:text-slate-200">{PRIMARY_ADMIN_EMAIL}</span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAdd();
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="mon-adresse@gmail.com"
              className="min-h-11 w-full min-w-0 sm:flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm sm:text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm sm:text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ajouter</span>
            </button>
          </form>

          {error ? (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          ) : null}

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Comptes Admin secondaires ({adminEmails.length}/10)
            </p>
            {adminEmails.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Aucun autre e-mail autorisé pour le moment.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {adminEmails.map((mail) => (
                  <li
                    key={mail}
                    className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-slate-200">{mail}</span>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleRemove(mail)}
                      aria-label={`Retirer ${mail}`}
                      className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg p-1 text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
