import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { FeedbackCategory, Fiche, FicheFeedbackDoc } from '../types';
import { db, stripUndefined } from './firebase';

const COLLECTION_NAME = 'fiche_feedback';

function makeReportId(): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).slice(2, 8);
  return `fb_${ts}_${rnd}`;
}

export async function submitFicheFeedback(params: {
  fiche: Fiche;
  section?: string;
  category: FeedbackCategory;
  message: string;
  user: User;
  displayName?: string;
}): Promise<string> {
  const cleanMsg = params.message.trim().slice(0, 1500);
  if (cleanMsg.length < 3) {
    throw new Error('Merci d’écrire un message d’au moins 3 caractères.');
  }

  const id = makeReportId();
  const payload: FicheFeedbackDoc = stripUndefined({
    id,
    ficheId: params.fiche.id.slice(0, 140),
    ficheTitre: params.fiche.titre.slice(0, 300),
    matiere: params.fiche.matiere.slice(0, 80),
    section: params.section?.trim() ? params.section.trim().slice(0, 150) : undefined,
    category: params.category,
    message: cleanMsg,
    status: 'open',
    authorUid: params.user.uid.slice(0, 128),
    authorName: (params.displayName || params.user.displayName || '').trim().slice(0, 120) || undefined,
    authorEmail: (params.user.email || '').trim().slice(0, 160) || undefined,
    createdAt: new Date().toISOString(),
  });

  await setDoc(doc(db, COLLECTION_NAME, id), payload);
  return id;
}

export function useAdminFeedbackInbox(isAdmin: boolean) {
  const [reports, setReports] = useState<FicheFeedbackDoc[]>([]);
  const [loading, setLoading] = useState<boolean>(isAdmin);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      setReports([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    const unsub = onSnapshot(
      collection(db, COLLECTION_NAME),
      (snap) => {
        const items: FicheFeedbackDoc[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as FicheFeedbackDoc;
          if (data && typeof data.id === 'string' && typeof data.message === 'string') {
            items.push(data);
          }
        });
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setReports(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Impossible de charger les retours étudiants.');
        setLoading(false);
      },
    );

    return unsub;
  }, [isAdmin]);

  const markResolved = useCallback(async (reportId: string, adminNote?: string) => {
    const cleanNote = adminNote?.trim().slice(0, 600);
    await updateDoc(
      doc(db, COLLECTION_NAME, reportId),
      stripUndefined({
        status: 'resolved',
        resolvedAt: new Date().toISOString(),
        ...(cleanNote ? { adminNote: cleanNote } : {}),
      }),
    );
  }, []);

  const reopenReport = useCallback(async (reportId: string) => {
    await updateDoc(doc(db, COLLECTION_NAME, reportId), {
      status: 'open',
    });
  }, []);

  const deleteReport = useCallback(async (reportId: string) => {
    await deleteDoc(doc(db, COLLECTION_NAME, reportId));
  }, []);

  const openCount = reports.filter((r) => r.status === 'open').length;

  return {
    reports,
    openCount,
    loading,
    error,
    markResolved,
    reopenReport,
    deleteReport,
  };
}
