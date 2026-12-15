import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import type { FicheStatutRevision, FlashcardStatut, QcmBestScore, UserProgress } from '../types';
import { db, stripUndefined } from './firebase';

const PROGRESS_KEY = 'revisel3_mdo_progress_v1';

export type SyncState = 'local' | 'syncing' | 'synced' | 'error';

const FICHE_STATUS_RANK: Record<FicheStatutRevision, number> = {
  a_voir: 0,
  en_cours: 1,
  maitrisee: 2,
};

function emptyProgress(): UserProgress {
  return {
    version: 1,
    ficheStatus: {},
    qcmScores: {},
    flashcardStatus: {},
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeProgress(raw: Partial<UserProgress> | null | undefined): UserProgress {
  if (!raw || typeof raw !== 'object') return emptyProgress();
  return {
    version: 1,
    ficheStatus: raw.ficheStatus && typeof raw.ficheStatus === 'object' ? raw.ficheStatus : {},
    qcmScores: raw.qcmScores && typeof raw.qcmScores === 'object' ? raw.qcmScores : {},
    flashcardStatus:
      raw.flashcardStatus && typeof raw.flashcardStatus === 'object' ? raw.flashcardStatus : {},
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

function loadLocalProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    return sanitizeProgress(JSON.parse(raw) as Partial<UserProgress>);
  } catch {
    return emptyProgress();
  }
}

function saveLocalProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / privacy mode failures gracefully
  }
}

function mergeProgress(local: UserProgress, remote: UserProgress): UserProgress {
  const ficheStatus: Record<string, FicheStatutRevision> = { ...remote.ficheStatus };
  for (const [id, st] of Object.entries(local.ficheStatus)) {
    const prev = ficheStatus[id];
    if (!prev || FICHE_STATUS_RANK[st] > FICHE_STATUS_RANK[prev]) {
      ficheStatus[id] = st;
    }
  }

  const flashcardStatus: Record<string, FlashcardStatut> = { ...remote.flashcardStatus };
  for (const [id, st] of Object.entries(local.flashcardStatus)) {
    const prev = flashcardStatus[id];
    if (!prev || (st === 'maitrise' && prev !== 'maitrise')) {
      flashcardStatus[id] = st;
    }
  }

  const qcmScores: Record<string, QcmBestScore> = { ...remote.qcmScores };
  for (const [id, sc] of Object.entries(local.qcmScores)) {
    const prev = qcmScores[id];
    const prevRatio = prev && prev.total > 0 ? prev.bestScore / prev.total : -1;
    const nextRatio = sc.total > 0 ? sc.bestScore / sc.total : 0;
    if (!prev || nextRatio > prevRatio) {
      qcmScores[id] = sc;
    }
  }

  return {
    version: 1,
    ficheStatus,
    qcmScores,
    flashcardStatus,
    updatedAt: new Date().toISOString(),
  };
}

function hasAnyProgress(p: UserProgress): boolean {
  return (
    Object.keys(p.ficheStatus).length > 0 ||
    Object.keys(p.qcmScores).length > 0 ||
    Object.keys(p.flashcardStatus).length > 0
  );
}

export function useProgress(user: User | null = null) {
  const [progress, setProgress] = useState<UserProgress>(() => loadLocalProgress());
  const [syncState, setSyncState] = useState<SyncState>(user ? 'syncing' : 'local');
  const didInitialMergeRef = useRef<string | null>(null);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PROGRESS_KEY && !user) {
        setProgress(loadLocalProgress());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [user]);

  const pushToCloud = useCallback(
    async (uid: string, next: UserProgress, currentUser: User) => {
      setSyncState('syncing');
      try {
        await setDoc(
          doc(db, 'users', uid),
          stripUndefined({
            version: 1,
            displayName: currentUser.displayName ?? undefined,
            email: currentUser.email ?? undefined,
            ficheStatus: next.ficheStatus,
            qcmScores: next.qcmScores,
            flashcardStatus: next.flashcardStatus,
            updatedAt: next.updatedAt,
          }),
          { merge: true },
        );
        setSyncState('synced');
      } catch {
        setSyncState('error');
      }
    },
    [],
  );

  useEffect(() => {
    if (!user) {
      didInitialMergeRef.current = null;
      setSyncState('local');
      setProgress(loadLocalProgress());
      return;
    }

    setSyncState('syncing');
    const userDocRef = doc(db, 'users', user.uid);

    const unsub = onSnapshot(
      userDocRef,
      (snap) => {
        const remote = snap.exists()
          ? sanitizeProgress(snap.data() as Partial<UserProgress>)
          : emptyProgress();

        if (didInitialMergeRef.current !== user.uid) {
          didInitialMergeRef.current = user.uid;
          const local = loadLocalProgress();
          if (hasAnyProgress(local)) {
            const merged = mergeProgress(local, remote);
            saveLocalProgress(merged);
            setProgress(merged);
            void pushToCloud(user.uid, merged, user);
            return;
          }
          if (!snap.exists()) {
            saveLocalProgress(remote);
            setProgress(remote);
            void pushToCloud(user.uid, remote, user);
            return;
          }
        }

        saveLocalProgress(remote);
        setProgress(remote);
        setSyncState('synced');
      },
      () => {
        setSyncState('error');
      },
    );

    return unsub;
  }, [user, pushToCloud]);

  const updateAndPersist = useCallback(
    (updater: (prev: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const updated = updater(prev);
        if (updated === prev) return prev;
        const next: UserProgress = { ...updated, updatedAt: new Date().toISOString() };
        saveLocalProgress(next);
        if (user) {
          void pushToCloud(user.uid, next, user);
        }
        return next;
      });
    },
    [user, pushToCloud],
  );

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
        const sanitized = sanitizeProgress(parsed);
        saveLocalProgress(sanitized);
        setProgress(sanitized);
        if (user) {
          await pushToCloud(user.uid, sanitized, user);
        }
        return { ok: true, message: 'Progression importée avec succès.' };
      } catch {
        return { ok: false, message: 'Impossible de lire ce fichier JSON.' };
      }
    },
    [user, pushToCloud],
  );

  const resetProgress = useCallback(() => {
    const fresh = emptyProgress();
    saveLocalProgress(fresh);
    setProgress(fresh);
    if (user) {
      void pushToCloud(user.uid, fresh, user);
    }
  }, [user, pushToCloud]);

  return {
    progress,
    syncState,
    getFicheStatus,
    setFicheStatus,
    recordQcmScore,
    setFlashcardStatus,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
