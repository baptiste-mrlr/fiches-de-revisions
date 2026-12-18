import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import type { Fiche, PersonalFicheNote, PersonalHighlight } from '../types';
import { db, stripUndefined } from './firebase';

const LOCAL_NOTE_PREFIX = 'revisel3_mdo_notes_v1_';

function loadAllLocalNotes(fiches: Fiche[]): Record<string, PersonalFicheNote> {
  const map: Record<string, PersonalFicheNote> = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(LOCAL_NOTE_PREFIX)) continue;
      const ficheId = key.slice(LOCAL_NOTE_PREFIX.length);
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<PersonalFicheNote>;
      const content = typeof parsed.content === 'string' ? parsed.content : '';
      const highlights = Array.isArray(parsed.highlights)
        ? (parsed.highlights as PersonalHighlight[])
        : [];
      if (content.trim().length > 0 || highlights.length > 0) {
        map[ficheId] = {
          ficheId,
          content,
          highlights,
          updatedAt:
            typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        };
      }
    }
    // Keep parameter referenced for future filtering if needed
    void fiches;
  } catch {
    // Ignore localStorage parsing failures
  }
  return map;
}

export function saveNoteToLocalAndCloud(
  note: PersonalFicheNote,
  user: User | null,
): Promise<void> {
  const clean: PersonalFicheNote = stripUndefined({
    ficheId: note.ficheId,
    content: note.content,
    highlights: note.highlights,
    updatedAt: note.updatedAt || new Date().toISOString(),
  });
  try {
    localStorage.setItem(`${LOCAL_NOTE_PREFIX}${clean.ficheId}`, JSON.stringify(clean));
  } catch {
    // Ignore localStorage quota failures
  }
  if (!user) return Promise.resolve();
  return setDoc(doc(db, 'users', user.uid, 'notes', clean.ficheId), clean);
}

export function useAllPersonalNotes(fiches: Fiche[], user: User | null) {
  const [notesByFicheId, setNotesByFicheId] = useState<Record<string, PersonalFicheNote>>(() =>
    loadAllLocalNotes(fiches),
  );
  const [loading, setLoading] = useState<boolean>(Boolean(user));

  useEffect(() => {
    const localNotes = loadAllLocalNotes(fiches);
    setNotesByFicheId(localNotes);

    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const notesCol = collection(db, 'users', user.uid, 'notes');
    const unsub = onSnapshot(
      notesCol,
      (snap) => {
        const merged: Record<string, PersonalFicheNote> = { ...loadAllLocalNotes(fiches) };
        for (const d of snap.docs) {
          const data = d.data() as Partial<PersonalFicheNote>;
          const ficheId = typeof data.ficheId === 'string' ? data.ficheId : d.id;
          const content = typeof data.content === 'string' ? data.content : '';
          const highlights = Array.isArray(data.highlights)
            ? (data.highlights as PersonalHighlight[])
            : [];
          const noteObj: PersonalFicheNote = {
            ficheId,
            content,
            highlights,
            updatedAt:
              typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
          };
          try {
            localStorage.setItem(`${LOCAL_NOTE_PREFIX}${ficheId}`, JSON.stringify(noteObj));
          } catch {
            // Ignore localStorage failures
          }
          if (content.trim().length > 0 || highlights.length > 0) {
            merged[ficheId] = noteObj;
          } else {
            delete merged[ficheId];
          }
        }
        setNotesByFicheId(merged);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );

    return unsub;
  }, [fiches, user]);

  const restoreNotesBatch = useCallback(
    async (incoming: Record<string, PersonalFicheNote>) => {
      const entries = Object.values(incoming).filter(
        (n) => n && typeof n.ficheId === 'string' && (n.content?.trim() || n.highlights?.length),
      );
      await Promise.all(entries.map((entry) => saveNoteToLocalAndCloud(entry, user)));
      setNotesByFicheId(loadAllLocalNotes(fiches));
    },
    [fiches, user],
  );

  const { totalWrittenNotes, totalHighlights } = useMemo(() => {
    let written = 0;
    let highlights = 0;
    for (const note of Object.values(notesByFicheId)) {
      if (note.content.trim().length > 0) written += 1;
      highlights += note.highlights.length;
    }
    return { totalWrittenNotes: written, totalHighlights: highlights };
  }, [notesByFicheId]);

  const removeHighlightFromFiche = useCallback(
    async (ficheId: string, highlightId: string) => {
      const existing = notesByFicheId[ficheId];
      if (!existing) return;
      const nextHighlights = existing.highlights.filter((h) => h.id !== highlightId);
      const updatedNote: PersonalFicheNote = {
        ...existing,
        highlights: nextHighlights,
        updatedAt: new Date().toISOString(),
      };
      await saveNoteToLocalAndCloud(updatedNote, user);
      setNotesByFicheId((prev) => {
        const next = { ...prev };
        if (updatedNote.content.trim().length > 0 || updatedNote.highlights.length > 0) {
          next[ficheId] = updatedNote;
        } else {
          delete next[ficheId];
        }
        return next;
      });
    },
    [notesByFicheId, user],
  );

  return {
    notesByFicheId,
    loading,
    totalWrittenNotes,
    totalHighlights,
    restoreNotesBatch,
    removeHighlightFromFiche,
  };
}
