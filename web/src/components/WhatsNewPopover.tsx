import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Sparkles, X } from 'lucide-react';
import type { Fiche, Matiere } from '../types';
import { getMatiereColors } from '../lib/palette';

interface WhatsNewPopoverProps {
  fiches: Fiche[];
  matieres: Matiere[];
  lastSeenNewsAt?: string;
  onMarkAllSeen: (latestIso: string) => void;
}

export function getFicheSortTimestamp(fiche: Fiche): string {
  return fiche.updatedAt || `${fiche.date_maj}T12:00:00.000Z`;
}

export function getFicheFreshnessBadge(fiche: Fiche): 'nouveau' | 'maj' | null {
  const ts = Date.parse(getFicheSortTimestamp(fiche));
  if (!Number.isFinite(ts)) return null;
  const ageDays = (Date.now() - ts) / 86_400_000;
  if (ageDays > 14 || ageDays < -2) return null;
  if (fiche.isOverridden) return 'maj';
  return 'nouveau';
}

export function WhatsNewPopover({
  fiches,
  matieres,
  lastSeenNewsAt,
  onMarkAllSeen,
}: WhatsNewPopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const matiereBySlug = useMemo(
    () => new Map(matieres.map((m) => [m.slug, m])),
    [matieres],
  );

  const recentFiches = useMemo(() => {
    return [...fiches]
      .sort((a, b) => getFicheSortTimestamp(b).localeCompare(getFicheSortTimestamp(a)))
      .slice(0, 6);
  }, [fiches]);

  const latestIso = recentFiches[0] ? getFicheSortTimestamp(recentFiches[0]) : '';

  const unreadCount = useMemo(() => {
    if (!lastSeenNewsAt) {
      return recentFiches.filter((f) => getFicheFreshnessBadge(f) !== null).length;
    }
    return recentFiches.filter((f) => getFicheSortTimestamp(f) > lastSeenNewsAt).length;
  }, [recentFiches, lastSeenNewsAt]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((o) => !o);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-label="Nouveautés et mises à jour des fiches"
        title="Nouveautés & mises à jour"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-indigo-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {open
        ? createPortal(
            <div
              className="no-print fixed inset-0 z-[55] bg-slate-950/25 sm:hidden"
              aria-hidden="true"
              onClick={() => setOpen(false)}
            />,
            document.body,
          )
        : null}

      {open ? (
        <div
          role="dialog"
          aria-label="Centre des nouveautés"
          className="animate-fade-slide-up fixed inset-x-3 top-16 z-[60] max-h-[75dvh] overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80 sm:max-h-none dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
              <span className="truncate">Nouveautés &amp; Mises à jour</span>
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {latestIso && unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onMarkAllSeen(latestIso)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                >
                  <CheckCheck className="h-3 w-3" aria-hidden="true" />
                  Tout lire
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer les notifications"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:hidden dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {recentFiches.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Aucune fiche publiée pour le moment.
            </p>
          ) : (
            <ul className="mt-2 max-h-[56dvh] space-y-1.5 overflow-y-auto pr-0.5 sm:max-h-72">
              {recentFiches.map((f) => {
                const mat = matiereBySlug.get(f.matiere);
                const colors = getMatiereColors(mat?.couleur ?? 'indigo');
                const badge = getFicheFreshnessBadge(f);
                const isUnread = lastSeenNewsAt
                  ? getFicheSortTimestamp(f) > lastSeenNewsAt
                  : badge !== null;

                return (
                  <li key={f.id} className="min-w-0">
                    <Link
                      to={`/matiere/${f.matiere}/${f.slug}`}
                      onClick={() => {
                        if (latestIso) onMarkAllSeen(latestIso);
                        setOpen(false);
                      }}
                      className={`block rounded-xl border p-2.5 transition hover:border-indigo-300 dark:hover:border-indigo-700 ${
                        isUnread
                          ? 'border-indigo-200 bg-indigo-50/40 dark:border-indigo-900/50 dark:bg-indigo-950/25'
                          : 'border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${colors.badge}`}>
                          {mat?.nomCourt ?? f.matiere}
                        </span>
                        <div className="flex items-center gap-1">
                          {badge === 'nouveau' ? (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              Nouveau
                            </span>
                          ) : badge === 'maj' ? (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                              Mis à jour
                            </span>
                          ) : null}
                          <span className="text-[10px] text-slate-400">{f.date_maj}</span>
                        </div>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs font-bold text-slate-900 dark:text-slate-100">
                        {f.titre}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
