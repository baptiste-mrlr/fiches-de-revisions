import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';
import type { ContentIndex, Fiche, FicheOverrideDoc } from '../types';
import { db, stripUndefined } from './firebase';
import { buildPlainSearchText, extractHeadingsAndAuthors, sanitizeFicheResources } from './ficheParser';

export function useCloudFiches(baseIndex: ContentIndex, isAdmin: boolean, adminEmail?: string | null) {
  const [overridesMap, setOverridesMap] = useState<Record<string, FicheOverrideDoc>>({});
  const [cloudReady, setCloudReady] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'fiches_overrides'),
      (snap) => {
        const next: Record<string, FicheOverrideDoc> = {};
        snap.forEach((docSnap) => {
          next[docSnap.id] = docSnap.data() as FicheOverrideDoc;
        });
        setOverridesMap(next);
        setCloudReady(true);
      },
      () => {
        setCloudReady(true);
      },
    );
    return unsub;
  }, []);

  const staticIds = useMemo(
    () => new Set(baseIndex.fiches.map((f) => f.id)),
    [baseIndex.fiches],
  );

  const mergedIndex = useMemo<ContentIndex>(() => {
    const result: Fiche[] = [];
    const seen = new Set<string>();

    for (const baseFiche of baseIndex.fiches) {
      seen.add(baseFiche.id);
      const override = overridesMap[baseFiche.id];
      if (override) {
        if (override.deleted) continue;
        result.push({
          ...override,
          isOverridden: true,
          isCustom: Boolean(override.isCustom),
        });
      } else {
        result.push(baseFiche);
      }
    }

    for (const [id, docData] of Object.entries(overridesMap)) {
      if (seen.has(id) || docData.deleted) continue;
      result.push({
        ...docData,
        isCustom: true,
        isOverridden: false,
      });
    }

    const visible = isAdmin ? result : result.filter((f) => f.statut === 'publie');
    visible.sort((a, b) => a.matiere.localeCompare(b.matiere) || a.chapitre.localeCompare(b.chapitre));

    return {
      ...baseIndex,
      fiches: visible,
    };
  }, [baseIndex, overridesMap, isAdmin]);

  const saveFicheOverride = useCallback(
    async (draft: {
      id: string;
      slug: string;
      sourcePath?: string;
      titre: string;
      matiere: string;
      chapitre: string;
      date_maj?: string;
      duree_lecture: number;
      mots_cles: string[];
      statut: 'publie' | 'brouillon';
      flashcards: Fiche['flashcards'];
      qcm: Fiche['qcm'];
      ressources?: Fiche['ressources'];
      body: string;
      isCustom?: boolean;
    }) => {
      const { headings, auteurs } = extractHeadingsAndAuthors(draft.body);
      const searchText = buildPlainSearchText({
        titre: draft.titre,
        chapitre: draft.chapitre,
        mots_cles: draft.mots_cles,
        body: draft.body,
        flashcards: draft.flashcards,
        qcm: draft.qcm,
      });

      const isCustom = draft.isCustom ?? !staticIds.has(draft.id);
      const today = new Date().toISOString().slice(0, 10);

      const payload: FicheOverrideDoc = stripUndefined({
        id: draft.id,
        slug: draft.slug,
        sourcePath:
          draft.sourcePath ||
          `content/fiches/${draft.matiere}/${draft.slug}.md`,
        titre: draft.titre.trim(),
        matiere: draft.matiere,
        chapitre: draft.chapitre.trim() || 'Chapitre',
        date_maj: draft.date_maj || today,
        duree_lecture: Math.max(1, Number(draft.duree_lecture) || 10),
        mots_cles: draft.mots_cles.filter(Boolean),
        statut: draft.statut,
        auteurs,
        headings,
        flashcards: draft.flashcards.map((fc, idx) => ({
          id: fc.id || `${draft.id}-fc-${idx + 1}`,
          recto: fc.recto,
          verso: fc.verso,
          tag: fc.tag || 'Notion',
        })),
        qcm: draft.qcm.map((q, idx) => ({
          id: q.id || `${draft.id}-q-${idx + 1}`,
          question: q.question,
          options: q.options,
          reponse_index: Number(q.reponse_index) || 0,
          explication: q.explication,
        })),
        ressources: (() => {
          const clean = sanitizeFicheResources(draft.ressources, draft.id);
          return clean.length > 0 ? clean : undefined;
        })(),
        body: draft.body,
        searchText,
        isCustom,
        updatedAt: new Date().toISOString(),
        updatedBy: adminEmail ?? undefined,
      });

      await setDoc(doc(db, 'fiches_overrides', draft.id), payload);
    },
    [staticIds, adminEmail],
  );

  const resetFicheToStatic = useCallback(async (ficheId: string) => {
    await deleteDoc(doc(db, 'fiches_overrides', ficheId));
  }, []);

  const deleteFiche = useCallback(
    async (ficheId: string) => {
      if (staticIds.has(ficheId)) {
        const base = baseIndex.fiches.find((f) => f.id === ficheId);
        if (!base) return;
        const payload: FicheOverrideDoc = stripUndefined({
          ...base,
          deleted: true,
          updatedAt: new Date().toISOString(),
          updatedBy: adminEmail ?? undefined,
        });
        await setDoc(doc(db, 'fiches_overrides', ficheId), payload);
      } else {
        await deleteDoc(doc(db, 'fiches_overrides', ficheId));
      }
    },
    [staticIds, baseIndex.fiches, adminEmail],
  );

  return {
    index: mergedIndex,
    cloudReady,
    staticIds,
    saveFicheOverride,
    resetFicheToStatic,
    deleteFiche,
  };
}
