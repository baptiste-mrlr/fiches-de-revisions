import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import type {
  AvatarColor,
  BannerStyle,
  FicheStatutRevision,
  FlashcardStatut,
  ParcoursL3,
  QcmAttemptEntry,
  QcmBestScore,
  UserFavorites,
  UserPreferences,
  UserProfileInfo,
  UserProgress,
} from '../types';
import { db, stripUndefined } from './firebase';
import {
  getStoredUiPreferences,
  sanitizeUiPreferences,
  saveUiPreferencesLocal,
} from './theme';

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

const VALID_BANNER_STYLES = new Set<BannerStyle>([
  'indigo',
  'violet',
  'emerald',
  'amber',
  'rose',
  'sky',
  'slate',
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
  if (
    typeof input.avatarColor === 'string' &&
    VALID_AVATAR_COLORS.has(input.avatarColor as AvatarColor)
  ) {
    clean.avatarColor = input.avatarColor as AvatarColor;
  }
  if (typeof input.avatarEmoji === 'string' && input.avatarEmoji.trim()) {
    clean.avatarEmoji = input.avatarEmoji.trim().slice(0, 16);
  }
  if (
    typeof input.bannerStyle === 'string' &&
    VALID_BANNER_STYLES.has(input.bannerStyle as BannerStyle)
  ) {
    clean.bannerStyle = input.bannerStyle as BannerStyle;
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

export function sanitizeQcmHistory(raw: unknown): QcmAttemptEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const valid: QcmAttemptEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<QcmAttemptEntry>;
    if (
      typeof entry.ficheId !== 'string' ||
      !entry.ficheId.trim() ||
      typeof entry.score !== 'number' ||
      !Number.isFinite(entry.score) ||
      typeof entry.total !== 'number' ||
      !Number.isFinite(entry.total) ||
      entry.total <= 0 ||
      typeof entry.date !== 'string' ||
      !entry.date.trim()
    ) {
      continue;
    }
    const cleanEntry: QcmAttemptEntry = {
      ficheId: entry.ficheId.trim().slice(0, 140),
      score: Math.max(0, Math.round(entry.score)),
      total: Math.max(1, Math.round(entry.total)),
      date: entry.date.trim().slice(0, 64),
      ...(typeof entry.matiere === 'string' && entry.matiere.trim()
        ? { matiere: entry.matiere.trim().slice(0, 80) }
        : {}),
    };
    const key = `${cleanEntry.ficheId}|${cleanEntry.date}|${cleanEntry.score}|${cleanEntry.total}`;
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push(cleanEntry);
  }
  return valid
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-150);
}

function sanitizeIdList(raw: unknown, max: number): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.trim() && !seen.has(item)) {
      seen.add(item);
      out.push(item.slice(0, 160));
      if (out.length >= max) break;
    }
  }
  return out;
}

export function sanitizeFavorites(raw: unknown): UserFavorites {
  if (!raw || typeof raw !== 'object') {
    return { fiches: [], flashcards: [], qcm: [] };
  }
  const input = raw as Record<string, unknown>;
  return {
    fiches: sanitizeIdList(input.fiches, 300),
    flashcards: sanitizeIdList(input.flashcards, 1500),
    qcm: sanitizeIdList(input.qcm, 1500),
  };
}

export function sanitizeExamDatesByMatiere(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [slug, dateVal] of Object.entries(raw as Record<string, unknown>)) {
    if (
      slug.trim() &&
      slug.length <= 80 &&
      typeof dateVal === 'string' &&
      ISO_DAY_RE.test(dateVal)
    ) {
      out[slug.trim()] = dateVal;
      count += 1;
      if (count >= 30) break;
    }
  }
  return count > 0 ? out : undefined;
}

function addTodayStudyDate(dates?: string[]): string[] {
  const today = getTodayLocalIso();
  if (dates && dates.includes(today)) return dates;
  return sanitizeStudyDates([...(dates ?? []), today]);
}

function emptyProgress(): UserProgress {
  const localPrefs = getStoredUiPreferences();
  return stripUndefined({
    version: 1,
    ficheStatus: {},
    qcmScores: {},
    qcmHistory: [],
    flashcardStatus: {},
    studyDates: [],
    favorites: { fiches: [], flashcards: [], qcm: [] },
    preferences: Object.keys(localPrefs).length > 0 ? localPrefs : undefined,
    updatedAt: new Date().toISOString(),
  });
}

function sanitizeProgress(raw: Partial<UserProgress> | null | undefined): UserProgress {
  if (!raw || typeof raw !== 'object') return emptyProgress();
  const profile = sanitizeProfileInfo(raw.profile);
  const studyDates = sanitizeStudyDates(raw.studyDates);
  const qcmHistory = sanitizeQcmHistory(raw.qcmHistory);
  const favorites = sanitizeFavorites(raw.favorites);
  const cleanPrefs = sanitizeUiPreferences(raw.preferences);
  const examDatesByMatiere = sanitizeExamDatesByMatiere(raw.examDatesByMatiere);
  const lastSeenNewsAt =
    typeof raw.lastSeenNewsAt === 'string' && raw.lastSeenNewsAt.trim()
      ? raw.lastSeenNewsAt.trim().slice(0, 64)
      : undefined;

  return stripUndefined({
    version: 1,
    ficheStatus: raw.ficheStatus && typeof raw.ficheStatus === 'object' ? raw.ficheStatus : {},
    qcmScores: raw.qcmScores && typeof raw.qcmScores === 'object' ? raw.qcmScores : {},
    qcmHistory,
    flashcardStatus:
      raw.flashcardStatus && typeof raw.flashcardStatus === 'object' ? raw.flashcardStatus : {},
    profile,
    studyDates,
    favorites,
    preferences: Object.keys(cleanPrefs).length > 0 ? cleanPrefs : undefined,
    examDatesByMatiere,
    lastSeenNewsAt,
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

function mergeFavorites(local?: UserFavorites, remote?: UserFavorites): UserFavorites {
  return sanitizeFavorites({
    fiches: [...(remote?.fiches ?? []), ...(local?.fiches ?? [])],
    flashcards: [...(remote?.flashcards ?? []), ...(local?.flashcards ?? [])],
    qcm: [...(remote?.qcm ?? []), ...(local?.qcm ?? [])],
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

  const qcmHistory = sanitizeQcmHistory([
    ...(remote.qcmHistory ?? []),
    ...(local.qcmHistory ?? []),
  ]);

  const profile = mergeProfileInfo(local.profile, remote.profile);
  const favorites = mergeFavorites(local.favorites, remote.favorites);
  const mergedPrefs = sanitizeUiPreferences({
    ...(local.preferences ?? {}),
    ...(remote.preferences ?? {}),
  });
  const examDatesByMatiere = sanitizeExamDatesByMatiere({
    ...(local.examDatesByMatiere ?? {}),
    ...(remote.examDatesByMatiere ?? {}),
  });
  const lastSeenNewsAt =
    remote.lastSeenNewsAt && local.lastSeenNewsAt
      ? remote.lastSeenNewsAt > local.lastSeenNewsAt
        ? remote.lastSeenNewsAt
        : local.lastSeenNewsAt
      : remote.lastSeenNewsAt || local.lastSeenNewsAt;

  return stripUndefined({
    version: 1,
    ficheStatus,
    qcmScores,
    qcmHistory,
    flashcardStatus,
    profile,
    studyDates,
    favorites,
    preferences: Object.keys(mergedPrefs).length > 0 ? mergedPrefs : undefined,
    examDatesByMatiere,
    lastSeenNewsAt,
    updatedAt: new Date().toISOString(),
  });
}

function hasAnyProgress(p: UserProgress): boolean {
  return (
    Object.keys(p.ficheStatus).length > 0 ||
    Object.keys(p.qcmScores).length > 0 ||
    Object.keys(p.flashcardStatus).length > 0 ||
    Boolean(p.profile && Object.keys(p.profile).length > 0) ||
    Boolean(p.studyDates && p.studyDates.length > 0) ||
    Boolean(
      p.favorites &&
        (p.favorites.fiches.length > 0 ||
          p.favorites.flashcards.length > 0 ||
          p.favorites.qcm.length > 0),
    ) ||
    Boolean(p.examDatesByMatiere && Object.keys(p.examDatesByMatiere).length > 0) ||
    Boolean(p.preferences && Object.keys(p.preferences).length > 0)
  );
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  totalStudyDays: number;
  last14Days: Array<{ date: string; shortLabel: string; active: boolean; isToday: boolean }>;
}

function shiftIsoDay(base: Date, deltaDays: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
}

export function computeStreakStats(studyDates: string[] = []): StreakStats {
  const clean = sanitizeStudyDates(studyDates);
  const dateSet = new Set(clean);
  const today = new Date();
  const todayIso = getTodayLocalIso(today);
  const yesterdayIso = getTodayLocalIso(shiftIsoDay(today, -1));

  let currentStreak = 0;
  if (dateSet.has(todayIso) || dateSet.has(yesterdayIso)) {
    let cursorOffset = dateSet.has(todayIso) ? 0 : -1;
    while (dateSet.has(getTodayLocalIso(shiftIsoDay(today, cursorOffset)))) {
      currentStreak += 1;
      cursorOffset -= 1;
    }
  }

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
      const cleanPrefs = sanitizeUiPreferences(next.preferences);
      const cleanFavs = sanitizeFavorites(next.favorites);
      const cleanExams = sanitizeExamDatesByMatiere(next.examDatesByMatiere);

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
          favorites: cleanFavs,
          preferences: Object.keys(cleanPrefs).length > 0 ? cleanPrefs : undefined,
          examDatesByMatiere: cleanExams,
          lastSeenNewsAt: next.lastSeenNewsAt,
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
            if (merged.preferences) {
              saveUiPreferencesLocal(merged.preferences);
            }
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

        if (remote.preferences) {
          saveUiPreferencesLocal(remote.preferences);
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
    (ficheId: string, score: number, total: number, matiere?: string) => {
      updateAndPersist((prev) => {
        const nowIso = new Date().toISOString();
        const existing = prev.qcmScores[ficheId];
        const prevRatio = existing && existing.total > 0 ? existing.bestScore / existing.total : -1;
        const nextRatio = total > 0 ? score / total : 0;
        const nextStudyDates = addTodayStudyDate(prev.studyDates);
        const nextHistory = sanitizeQcmHistory([
          ...(prev.qcmHistory ?? []),
          {
            ficheId,
            score,
            total,
            date: nowIso,
            ...(matiere ? { matiere } : {}),
          },
        ]);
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
                    updatedAt: nowIso,
                  },
                },
          qcmHistory: nextHistory,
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

  const toggleFavorite = useCallback(
    (kind: keyof UserFavorites, itemId: string) => {
      if (!itemId.trim()) return;
      updateAndPersist((prev) => {
        const current = sanitizeFavorites(prev.favorites);
        const list = current[kind];
        const nextList = list.includes(itemId)
          ? list.filter((id) => id !== itemId)
          : [itemId, ...list];
        return {
          ...prev,
          favorites: {
            ...current,
            [kind]: nextList,
          },
        };
      });
    },
    [updateAndPersist],
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      updateAndPersist((prev) => {
        const nextPrefs = sanitizeUiPreferences({
          ...(prev.preferences ?? {}),
          ...patch,
        });
        saveUiPreferencesLocal(nextPrefs);
        return {
          ...prev,
          preferences: Object.keys(nextPrefs).length > 0 ? nextPrefs : undefined,
        };
      });
    },
    [updateAndPersist],
  );

  const setMatiereExamDate = useCallback(
    (matiereSlug: string, isoDate: string | null) => {
      updateAndPersist((prev) => {
        const current = { ...(prev.examDatesByMatiere ?? {}) };
        if (isoDate && ISO_DAY_RE.test(isoDate)) {
          current[matiereSlug] = isoDate;
        } else {
          delete current[matiereSlug];
        }
        return {
          ...prev,
          examDatesByMatiere: sanitizeExamDatesByMatiere(current),
        };
      });
    },
    [updateAndPersist],
  );

  const markNewsSeen = useCallback(
    (isoTimestamp?: string) => {
      const value = isoTimestamp || new Date().toISOString();
      updateAndPersist((prev) => ({
        ...prev,
        lastSeenNewsAt: value,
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
        if (sanitized.preferences) {
          saveUiPreferencesLocal(sanitized.preferences);
        }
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
        preferences: prev.preferences,
        examDatesByMatiere: prev.examDatesByMatiere,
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
    toggleFavorite,
    updatePreferences,
    setMatiereExamDate,
    markNewsSeen,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
