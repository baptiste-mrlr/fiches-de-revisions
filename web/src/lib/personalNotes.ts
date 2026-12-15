import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import type { HighlightColor, PersonalFicheNote, PersonalHighlight } from '../types';
import { db, stripUndefined } from './firebase';

function getLocalNoteKey(ficheId: string): string {
  return `revisel3_mdo_notes_v1_${ficheId}`;
}

function emptyNote(ficheId: string): PersonalFicheNote {
  return {
    ficheId,
    content: '',
    highlights: [],
    updatedAt: new Date().toISOString(),
  };
}

function loadLocalNote(ficheId: string): PersonalFicheNote {
  try {
    const raw = localStorage.getItem(getLocalNoteKey(ficheId));
    if (!raw) return emptyNote(ficheId);
    const parsed = JSON.parse(raw) as Partial<PersonalFicheNote>;
    return {
      ficheId,
      content: typeof parsed.content === 'string' ? parsed.content : '',
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return emptyNote(ficheId);
  }
}

function saveLocalNote(note: PersonalFicheNote): void {
  try {
    localStorage.setItem(getLocalNoteKey(note.ficheId), JSON.stringify(note));
  } catch {
    // Ignore storage failures
  }
}

function hasNoteContent(n: PersonalFicheNote): boolean {
  return n.content.trim().length > 0 || n.highlights.length > 0;
}

export function useFicheNotes(ficheId: string, user: User | null) {
  const [note, setNote] = useState<PersonalFicheNote>(() => loadLocalNote(ficheId));
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const mergedForKeyRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const pushNoteCloud = useCallback(
    async (uid: string, nextNote: PersonalFicheNote) => {
      setSavingState('saving');
      try {
        await setDoc(
          doc(db, 'users', uid, 'notes', nextNote.ficheId),
          stripUndefined({
            ficheId: nextNote.ficheId,
            content: nextNote.content,
            highlights: nextNote.highlights,
            updatedAt: nextNote.updatedAt,
          }),
        );
        setSavingState('saved');
      } catch {
        setSavingState('error');
      }
    },
    [],
  );

  useEffect(() => {
    setNote(loadLocalNote(ficheId));
    setSavingState('idle');
    mergedForKeyRef.current = null;

    if (!user || !ficheId) return;

    const mergeKey = `${user.uid}:${ficheId}`;
    const noteRef = doc(db, 'users', user.uid, 'notes', ficheId);

    const unsub = onSnapshot(
      noteRef,
      (snap) => {
        const remote = snap.exists()
          ? ({
              ficheId,
              content: typeof snap.data().content === 'string' ? snap.data().content : '',
              highlights: Array.isArray(snap.data().highlights)
                ? (snap.data().highlights as PersonalHighlight[])
                : [],
              updatedAt:
                typeof snap.data().updatedAt === 'string'
                  ? snap.data().updatedAt
                  : new Date().toISOString(),
            } satisfies PersonalFicheNote)
          : emptyNote(ficheId);

        if (mergedForKeyRef.current !== mergeKey) {
          mergedForKeyRef.current = mergeKey;
          const local = loadLocalNote(ficheId);
          if (hasNoteContent(local) && !hasNoteContent(remote)) {
            const toUpload = { ...local, updatedAt: new Date().toISOString() };
            saveLocalNote(toUpload);
            setNote(toUpload);
            void pushNoteCloud(user.uid, toUpload);
            return;
          }
        }

        saveLocalNote(remote);
        setNote(remote);
        setSavingState('saved');
      },
      () => {
        setSavingState('error');
      },
    );

    return () => {
      unsub();
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [ficheId, user, pushNoteCloud]);

  const persistNote = useCallback(
    (next: PersonalFicheNote, immediate = true) => {
      saveLocalNote(next);
      setNote(next);
      if (!user) {
        setSavingState('saved');
        return;
      }
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
      if (immediate) {
        void pushNoteCloud(user.uid, next);
      } else {
        setSavingState('saving');
        debounceTimerRef.current = window.setTimeout(() => {
          void pushNoteCloud(user.uid, next);
        }, 550);
      }
    },
    [user, pushNoteCloud],
  );

  const updateNoteContent = useCallback(
    (content: string, immediate = false) => {
      const next: PersonalFicheNote = {
        ...note,
        ficheId,
        content,
        updatedAt: new Date().toISOString(),
      };
      persistNote(next, immediate);
    },
    [note, ficheId, persistNote],
  );

  const addHighlight = useCallback(
    (text: string, color: HighlightColor, comment?: string) => {
      const clean = text.trim();
      if (!clean) return;
      const item: PersonalHighlight = stripUndefined({
        id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: clean.slice(0, 1200),
        color,
        comment: comment?.trim() || undefined,
        createdAt: new Date().toISOString(),
      });
      const next: PersonalFicheNote = {
        ...note,
        ficheId,
        highlights: [item, ...note.highlights].slice(0, 200),
        updatedAt: new Date().toISOString(),
      };
      persistNote(next, true);
    },
    [note, ficheId, persistNote],
  );

  const updateHighlightComment = useCallback(
    (highlightId: string, comment: string) => {
      const next: PersonalFicheNote = {
        ...note,
        ficheId,
        highlights: note.highlights.map((h) =>
          h.id === highlightId ? stripUndefined({ ...h, comment: comment.trim() || undefined }) : h,
        ),
        updatedAt: new Date().toISOString(),
      };
      persistNote(next, true);
    },
    [note, ficheId, persistNote],
  );

  const removeHighlight = useCallback(
    (highlightId: string) => {
      const next: PersonalFicheNote = {
        ...note,
        ficheId,
        highlights: note.highlights.filter((h) => h.id !== highlightId),
        updatedAt: new Date().toISOString(),
      };
      persistNote(next, true);
    },
    [note, ficheId, persistNote],
  );

  return {
    note,
    savingState,
    updateNoteContent,
    addHighlight,
    updateHighlightComment,
    removeHighlight,
  };
}
