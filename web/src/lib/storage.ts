import { useCallback, useEffect, useState } from 'react';
import type { FicheStatutRevision, FlashcardStatut, UserProgress } from '../types';

const PROGRESS_KEY = 'revisel3_mdo_progress_v1';

function emptyProgress(): UserProgress {
  return {
    version: 1,
    ficheStatus: {},
    qcmScores: {},
    flashcardStatus: {},
    updatedAt: new Date().toISOString(),
  };
}

function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      version: 1,
      ficheStatus: parsed.ficheStatus && typeof parsed.ficheStatus === 'object' ? parsed.ficheStatus : {},
      qcmScores: parsed.qcmScores && typeof parsed.qcmScores === 'object' ? parsed.qcmScores : {},
      flashcardStatus:
        parsed.flashcardStatus && typeof parsed.flashcardStatus === 'object' ? parsed.flashcardStatus : {},
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return emptyProgress();
  }
}

function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / privacy mode failures gracefully
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PROGRESS_KEY) {
        setProgress(loadProgress());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateAndPersist = useCallback((updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = { ...updater(prev), updatedAt: new Date().toISOString() };
      saveProgress(next);
      return next;
    });
  }, []);

  const getFicheStatus = useCallback(
    (ficheId: string): FicheStatutRevision => progress.ficheStatus[ficheId] ?? 'a_voir',
    [progress.ficheStatus],
  );

  const setFicheStatus = useCallback(
    (ficheId: string, status: FicheStatutRevision) => {
      updateAndPersist((prev) => ({
        ...prev,
        ficheStatus: { ...prev.ficheStatus, [ficheId]: status },
      }));
    },
    [updateAndPersist],
  );

  const recordQcmScore = useCallback(
    (ficheId: string, score: number, total: number) => {
      updateAndPersist((prev) => {
        const existing = prev.qcmScores[ficheId];
        const prevRatio = existing && existing.total > 0 ? existing.bestScore / existing.total : -1;
        const nextRatio = total > 0 ? score / total : 0;
        if (existing && prevRatio > nextRatio) {
          return prev;
        }
        return {
          ...prev,
          qcmScores: {
            ...prev.qcmScores,
            [ficheId]: {
              bestScore: score,
              total,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [updateAndPersist],
  );

  const setFlashcardStatus = useCallback(
    (cardId: string, status: FlashcardStatut) => {
      updateAndPersist((prev) => ({
        ...prev,
        flashcardStatus: { ...prev.flashcardStatus, [cardId]: status },
      }));
    },
    [updateAndPersist],
  );

  const exportProgressJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revisel3-mdo-progression-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [progress]);

  const importProgressJson = useCallback(
    async (file: File): Promise<{ ok: boolean; message: string }> => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<UserProgress>;
        if (!parsed || parsed.version !== 1 || typeof parsed.ficheStatus !== 'object') {
          return { ok: false, message: 'Format JSON invalide pour ReviseL3-MDO.' };
        }
        const sanitized: UserProgress = {
          version: 1,
          ficheStatus: parsed.ficheStatus ?? {},
          qcmScores: parsed.qcmScores ?? {},
          flashcardStatus: parsed.flashcardStatus ?? {},
          updatedAt: new Date().toISOString(),
        };
        saveProgress(sanitized);
        setProgress(sanitized);
        return { ok: true, message: 'Progression importée avec succès.' };
      } catch {
        return { ok: false, message: 'Impossible de lire ce fichier JSON.' };
      }
    },
    [],
  );

  const resetProgress = useCallback(() => {
    const fresh = emptyProgress();
    saveProgress(fresh);
    setProgress(fresh);
  }, []);

  return {
    progress,
    getFicheStatus,
    setFicheStatus,
    recordQcmScore,
    setFlashcardStatus,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
