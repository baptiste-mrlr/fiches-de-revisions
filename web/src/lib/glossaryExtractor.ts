import type { Fiche, Matiere } from '../types';
import { splitAdmonitions, splitMarkdownBySections, type AdmonitionType } from './admonitions';

export type GlossaryEntryType = 'definition' | 'auteur' | 'formule';

export interface GlossaryEntry {
  id: string;
  type: GlossaryEntryType;
  title: string;
  letter: string;
  content: string;
  ficheId: string;
  ficheTitre: string;
  ficheSlug: string;
  matiereSlug: string;
  matiereNom: string;
  matiereCouleur: string;
  sectionId?: string;
  sectionTitle?: string;
  searchText: string;
}

const INCLUDED_TYPES = new Set<AdmonitionType>(['definition', 'auteur', 'formule']);

function normalizeInitialLetter(text: string): string {
  const clean = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^[^a-zA-Z0-9]+/, '')
    .trim();
  const first = clean.charAt(0).toUpperCase();
  return /^[A-Z]$/.test(first) ? first : '#';
}

function inferEntryTitle(rawTitle: string, content: string, fallback: string): string {
  if (rawTitle.trim()) return rawTitle.trim();
  const firstBold = content.match(/\*\*([^*]{2,90})\*\*/);
  if (firstBold) return firstBold[1].trim();
  const firstLine = content.split('\n')[0]?.replace(/[#>*`$]/g, '').trim() ?? '';
  if (firstLine) return firstLine.slice(0, 80);
  return fallback;
}

export function extractGlossaryEntries(
  fiches: Fiche[],
  matieres: Matiere[],
): GlossaryEntry[] {
  const matiereBySlug = new Map(matieres.map((m) => [m.slug, m]));
  const entries: GlossaryEntry[] = [];

  for (const fiche of fiches) {
    if (fiche.statut !== 'publie') continue;
    const matiere = matiereBySlug.get(fiche.matiere);
    const { intro, sections } = splitMarkdownBySections(fiche.body);

    const blocks: Array<{ sectionId?: string; sectionTitle?: string; markdown: string }> = [
      ...(intro ? [{ markdown: intro }] : []),
      ...sections.map((s) => ({
        sectionId: s.id,
        sectionTitle: s.title,
        markdown: s.markdown,
      })),
    ];

    let counter = 0;
    for (const block of blocks) {
      const segments = splitAdmonitions(block.markdown);
      for (const seg of segments) {
        if (seg.kind !== 'admonition' || !INCLUDED_TYPES.has(seg.type)) continue;
        counter += 1;
        const type = seg.type as GlossaryEntryType;
        const title = inferEntryTitle(
          seg.title,
          seg.content,
          block.sectionTitle || fiche.titre,
        );
        const letter = normalizeInitialLetter(title);

        entries.push({
          id: `${fiche.id}-gl-${counter}`,
          type,
          title,
          letter,
          content: seg.content,
          ficheId: fiche.id,
          ficheTitre: fiche.titre,
          ficheSlug: fiche.slug,
          matiereSlug: fiche.matiere,
          matiereNom: matiere?.nomCourt ?? fiche.matiere,
          matiereCouleur: matiere?.couleur ?? 'indigo',
          sectionId: block.sectionId,
          sectionTitle: block.sectionTitle,
          searchText: `${title} ${seg.content} ${fiche.titre} ${matiere?.nom ?? ''}`.toLowerCase(),
        });
      }
    }
  }

  return entries.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
}
