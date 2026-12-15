import { useEffect, useMemo, useState } from 'react';
import type { ContentIndex, Fiche, FicheStatutRevision } from '../types';

export interface RecentFicheMeta {
  ficheId: string;
  ficheSlug: string;
  matiereSlug: string;
  titre: string;
  chapitre: string;
  visitedAt: string;
}

const RECENT_KEY = 'revisel3_last_visited_v1';
const RECENT_EVENT = 'revisel3:recent-fiche';

export function loadRecentFiche(): RecentFicheMeta | null {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RecentFicheMeta>;
    if (!parsed.ficheId || !parsed.ficheSlug || !parsed.matiereSlug) return null;
    return {
      ficheId: parsed.ficheId,
      ficheSlug: parsed.ficheSlug,
      matiereSlug: parsed.matiereSlug,
      titre: parsed.titre || '',
      chapitre: parsed.chapitre || '',
      visitedAt: parsed.visitedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function recordRecentFiche(fiche: Fiche): void {
  const payload: RecentFicheMeta = {
    ficheId: fiche.id,
    ficheSlug: fiche.slug,
    matiereSlug: fiche.matiere,
    titre: fiche.titre,
    chapitre: fiche.chapitre,
    visitedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new Event(RECENT_EVENT));
}

export function useRecentFiche(
  index: ContentIndex,
  getFicheStatus: (ficheId: string) => FicheStatutRevision,
) {
  const [recentMeta, setRecentMeta] = useState<RecentFicheMeta | null>(() => loadRecentFiche());

  useEffect(() => {
    const refresh = () => setRecentMeta(loadRecentFiche());
    window.addEventListener(RECENT_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(RECENT_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const lastVisitedFiche = useMemo<Fiche | null>(() => {
    if (!recentMeta) return null;
    return (
      index.fiches.find(
        (f) =>
          f.id === recentMeta.ficheId ||
          (f.matiere === recentMeta.matiereSlug && f.slug === recentMeta.ficheSlug),
      ) ?? null
    );
  }, [index.fiches, recentMeta]);

  const fallbackResumeFiche = useMemo<Fiche | null>(() => {
    if (lastVisitedFiche) return lastVisitedFiche;
    return (
      index.fiches.find((f) => getFicheStatus(f.id) === 'en_cours') ??
      index.fiches.find((f) => getFicheStatus(f.id) === 'a_voir') ??
      index.fiches[0] ??
      null
    );
  }, [lastVisitedFiche, index.fiches, getFicheStatus]);

  return {
    lastVisitedFiche,
    fallbackResumeFiche,
    visitedAt: recentMeta?.visitedAt ?? null,
  };
}
