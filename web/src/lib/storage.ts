import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import type {
  AvatarColor,
  FicheStatutRevision,
  FlashcardStatut,
  ParcoursL3,
  QcmBestScore,
  UserProfileInfo,
  UserProgress,
} from '../types';
import { db, stripUndefined } from './firebase';

const PROGRESS_KEY = 'revisel3_mdo_progress_v1';

export type SyncState = 'local' | 'syncing' | 'synced' | 'error';

const FICHE_STATUS_RANK: Record<FicheStatutRevision, number> = {
  a_voir: 0,
  en_cours: 1,
  maitrisee: 2,
};

const VALID_AVATAR_COLORS = new Set<AvatarColor>([
  'indigo',
  'violet',
  'emerald',
  'amber',
  'rose',
  'sky',
  'teal',
  'orange',
]);

const VALID_PARCOURS = new Set<ParcoursL3>([
  'formation_initiale',
  'alternance',
  'formation_continue',
]);

const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayLocalIso(baseDate: Date = new Date()): string {
  const year = baseDate.getFullYear();
  const month = String(baseDate.getMonth() + 1).padStart(2, '0');
  const day = String(baseDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function sanitizeProfileInfo(raw: unknown): UserProfileInfo | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const input = raw as Record<string, unknown>;
  const clean: UserProfileInfo = {};

  if (typeof input.firstName === 'string' && input.firstName.trim()) {
    clean.firstName = input.firstName.trim().slice(0, 80);
  }
  if (typeof input.lastName === 'string' && input.lastName.trim()) {
    clean.lastName = input.lastName.trim().slice(0, 80);
  }
  if (typeof input.avatarColor === 'string' && VALID_AVATAR_COLORS.has(input.avatarColor as AvatarColor)) {
    clean.avatarColor = input.avatarColor as AvatarColor;
  }
  if (typeof input.avatarEmoji === 'string' && input.avatarEmoji.trim()) {
    clean.avatarEmoji = input.avatarEmoji.trim().slice(0, 16);
  }
  if (
    typeof input.photoDataUrl === 'string' &&
    input.photoDataUrl.startsWith('data:image/') &&
    input.photoDataUrl.length <= 150000
  ) {
    clean.photoDataUrl = input.photoDataUrl;
  }
  if (typeof input.parcours === 'string' && VALID_PARCOURS.has(input.parcours as ParcoursL3)) {
    clean.parcours = input.parcours as ParcoursL3;
  }
  if (typeof input.tdGroup === 'string' && input.tdGroup.trim()) {
    clean.tdGroup = input.tdGroup.trim().slice(0, 40);
  }
  if (typeof input.entreprise === 'string' && input.entreprise.trim()) {
    clean.entreprise = input.entreprise.trim().slice(0, 120);
  }
  if (typeof input.targetGrade === 'number' && Number.isFinite(input.targetGrade)) {
    const clamped = Math.max(0, Math.min(20, Math.round(input.targetGrade * 10) / 10));
    clean.targetGrade = clamped;
  }
  if (typeof input.examDate === 'string' && input.examDate.trim()) {
    clean.examDate = input.examDate.trim().slice(0, 32);
  }
  if (typeof input.bio === 'string' && input.bio.trim()) {
    clean.bio = input.bio.trim().slice(0, 400);
  }

  return Object.keys(clean).length > 0 ? stripUndefined(clean) : undefined;
}

export function sanitizeStudyDates(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && ISO_DAY_RE.test(item)) {
      valid.add(item);
    }
  }
  return Array.from(valid).sort().slice(-365);
}

function addTodayStudyDate(dates?: string[]): string[] {
  const today = getTodayLocalIso();
  if (dates && dates.includes(today)) return dates;
  return sanitizeStudyDates([...(dates ?? []), today]);
}

function emptyProgress(): UserProgress {
  return {
    version: 1,
    ficheStatus: {},
    qcmScores: {},
    flashcardStatus: {},
    studyDates: [],
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeProgress(raw: Partial<UserProgress> | null | undefined): UserProgress {
  if (!raw || typeof raw !== 'object') return emptyProgress();
  const profile = sanitizeProfileInfo(raw.profile);
  const studyDates = sanitizeStudyDates(raw.studyDates);
  return stripUndefined({
    version: 1,
    ficheStatus: raw.ficheStatus && typeof raw.ficheStatus === 'object' ? raw.ficheStatus : {},
    qcmScores: raw.qcmScores && typeof raw.qcmScores === 'object' ? raw.qcmScores : {},
    flashcardStatus:
      raw.flashcardStatus && typeof raw.flashcardStatus === 'object' ? raw.flashcardStatus : {},
    profile,
    studyDates,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  });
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

function mergeProfileInfo(
  localProfile?: UserProfileInfo,
  remoteProfile?: UserProfileInfo,
): UserProfileInfo | undefined {
  if (!localProfile && !remoteProfile) return undefined;
  return sanitizeProfileInfo({
    ...(localProfile ?? {}),
    ...(remoteProfile ?? {}),
  });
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

  const studyDates = sanitizeStudyDates([
    ...(remote.studyDates ?? []),
    ...(local.studyDates ?? []),
  ]);

  const profile = mergeProfileInfo(local.profile, remote.profile);

  return stripUndefined({
    version: 1,
    ficheStatus,
    qcmScores,
    flashcardStatus,
    profile,
    studyDates,
    updatedAt: new Date().toISOString(),
  });
}

function hasAnyProgress(p: UserProgress): boolean {
  return (
    Object.keys(p.ficheStatus).length > 0 ||
    Object.keys(p.qcmScores).length > 0 ||
    Object.keys(p.flashcardStatus).length > 0 ||
    Boolean(p.profile && Object.keys(p.profile).length > 0) ||
    Boolean(p.studyDates && p.studyDates.length > 0)
  );
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  totalStudyDays: number;
  last14Days: Array<{ date: string; shortLabel: string; active: boolean; isToday: boolean }>;
}

function shiftIsoDay(base: Date, deltaDays: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return d;
}

export function computeStreakStats(studyDates: string[] = []): StreakStats {
  const clean = sanitizeStudyDates(studyDates);
  const dateSet = new Set(clean);
  const today = new Date();
  const todayIso = getTodayLocalIso(today);
  const yesterdayIso = getTodayLocalIso(shiftIsoDay(today, -1));

  // Current streak counts consecutive days ending today (or yesterday if not studied yet today)
  let currentStreak = 0;
  if (dateSet.has(todayIso) || dateSet.has(yesterdayIso)) {
    let cursorOffset = dateSet.has(todayIso) ? 0 : -1;
    while (dateSet.has(getTodayLocalIso(shiftIsoDay(today, cursorOffset)))) {
      currentStreak += 1;
      cursorOffset -= 1;
    }
  }

  // Longest streak across all recorded dates
  let longestStreak = 0;
  let running = 0;
  let prevDayMs: number | null = null;
  for (const iso of clean) {
    const [y, m, d] = iso.split('-').map(Number);
    const utcMs = Date.UTC(y, m - 1, d);
    if (prevDayMs !== null && utcMs - prevDayMs === 86_400_000) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevDayMs = utcMs;
  }

  const last14Days: StreakStats['last14Days'] = [];
  for (let offset = -13; offset <= 0; offset += 1) {
    const dayDate = shiftIsoDay(today, offset);
    const iso = getTodayLocalIso(dayDate);
    const shortLabel = dayDate.toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase();
    last14Days.push({
      date: iso,
      shortLabel,
      active: dateSet.has(iso),
      isToday: iso === todayIso,
    });
  }

  return {
    currentStreak,
    longestStreak,
    totalStudyDays: clean.length,
    last14Days,
  };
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

  const pushToCloud = useCallback(async (uid: string, next: UserProgress, currentUser: User) => {
    setSyncState('syncing');
    try {
      const cleanProfile = sanitizeProfileInfo(next.profile);
      await setDoc(
        doc(db, 'users', uid),
        stripUndefined({
          version: 1,
          displayName: currentUser.displayName?.trim() || undefined,
          email: currentUser.email ?? undefined,
          ficheStatus: next.ficheStatus,
          qcmScores: next.qcmScores,
          flashcardStatus: next.flashcardStatus,
          profile: cleanProfile,
          studyDates: next.studyDates ?? [],
          updatedAt: next.updatedAt,
        }),
      );
      setSyncState('synced');
    } catch {
      setSyncState('error');
    }
  }, []);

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
        const next: UserProgress = stripUndefined({
          ...updated,
          updatedAt: new Date().toISOString(),
        });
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
        studyDates: addTodayStudyDate(prev.studyDates),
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
        const nextStudyDates = addTodayStudyDate(prev.studyDates);
        if (existing && prevRatio > nextRatio && nextStudyDates === prev.studyDates) {
          return prev;
        }
        return {
          ...prev,
          qcmScores:
            existing && prevRatio > nextRatio
              ? prev.qcmScores
              : {
                  ...prev.qcmScores,
                  [ficheId]: {
                    bestScore: score,
                    total,
                    updatedAt: new Date().toISOString(),
                  },
                },
          studyDates: nextStudyDates,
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
        studyDates: addTodayStudyDate(prev.studyDates),
      }));
    },
    [updateAndPersist],
  );

  const updateProfileInfo = useCallback(
    (nextProfile: UserProfileInfo) => {
      const sanitized = sanitizeProfileInfo(nextProfile);
      updateAndPersist((prev) => {
        const updated = { ...prev };
        if (sanitized) {
          updated.profile = sanitized;
        } else {
          delete updated.profile;
        }
        return updated;
      });
    },
    [updateAndPersist],
  );

  const recordStudyActivity = useCallback(() => {
    updateAndPersist((prev) => {
      const nextDates = addTodayStudyDate(prev.studyDates);
      if (nextDates === prev.studyDates) return prev;
      return {
        ...prev,
        studyDates: nextDates,
      };
    });
  }, [updateAndPersist]);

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
    setProgress((prev) => {
      const fresh: UserProgress = stripUndefined({
        ...emptyProgress(),
        profile: prev.profile,
      });
      saveLocalProgress(fresh);
      if (user) {
        void pushToCloud(user.uid, fresh, user);
      }
      return fresh;
    });
  }, [user, pushToCloud]);

  return {
    progress,
    syncState,
    getFicheStatus,
    setFicheStatus,
    recordQcmScore,
    setFlashcardStatus,
    updateProfileInfo,
    recordStudyActivity,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
