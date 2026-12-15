import YAML from 'yaml';
import type { Fiche, Flashcard, HeadingItem, QcmQuestion } from '../types';
import { slugifyHeading } from './admonitions';

export function extractHeadingsAndAuthors(body: string): {
  headings: HeadingItem[];
  auteurs: string[];
} {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const headings: HeadingItem[] = [];
  const auteurs: string[] = [];
  const seenSlugs = new Map<string, number>();
  let inCodeFence = false;
  let openAdmonition: { type: string; title: string; lines: string[] } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const admOpen = trimmed.match(
      /^:::(definition|auteur|formule|vigilance|exemple)(?:\[([^\]]+)\]|(?:\s+(.*)))?$/,
    );
    if (admOpen && !openAdmonition) {
      const title = (admOpen[2] ?? admOpen[3] ?? '').trim();
      openAdmonition = { type: admOpen[1], title, lines: [] };
      if (admOpen[1] === 'auteur' && title) {
        auteurs.push(title);
      }
      continue;
    }

    if (trimmed === ':::' && openAdmonition) {
      if (openAdmonition.type === 'auteur') {
        const boldAuthors = openAdmonition.lines.join('\n').match(/\*\*([^*]{3,90})\*\*/g);
        if (boldAuthors) {
          for (const b of boldAuthors) {
            auteurs.push(b.replace(/\*\*/g, '').trim());
          }
        }
      }
      openAdmonition = null;
      continue;
    }

    if (openAdmonition) {
      openAdmonition.lines.push(trimmed);
    }

    const headingMatch = trimmed.match(/^(#{2,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawTitle = headingMatch[2]
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/\$+/g, '')
        .trim();
      const baseSlug = slugifyHeading(rawTitle) || `section-${headings.length + 1}`;
      const count = seenSlugs.get(baseSlug) || 0;
      seenSlugs.set(baseSlug, count + 1);
      const id = count === 0 ? baseSlug : `${baseSlug}-${count + 1}`;
      headings.push({ id, text: rawTitle, level });
    }
  }

  return { headings, auteurs: [...new Set(auteurs)] };
}

export function buildPlainSearchText(params: {
  titre: string;
  chapitre: string;
  mots_cles: string[];
  body: string;
  flashcards: Flashcard[];
  qcm: QcmQuestion[];
}): string {
  const parts = [
    params.titre,
    params.chapitre,
    ...params.mots_cles,
    params.body
      .replace(/```mermaid[\s\S]*?```/g, ' ')
      .replace(/:::(definition|auteur|formule|vigilance|exemple)/g, ' ')
      .replace(/:::/g, ' ')
      .replace(/[#*_`>|]/g, ' ')
      .replace(/\s+/g, ' '),
    ...params.flashcards.flatMap((c) => [c.recto, c.verso, c.tag]),
    ...params.qcm.flatMap((q) => [q.question, ...q.options, q.explication]),
  ];
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

export function exportFicheToMarkdown(fiche: Fiche): string {
  const frontmatter = {
    id: fiche.id,
    titre: fiche.titre,
    matiere: fiche.matiere,
    chapitre: fiche.chapitre,
    date_maj: fiche.date_maj,
    duree_lecture: fiche.duree_lecture,
    mots_cles: fiche.mots_cles,
    statut: fiche.statut,
    flashcards: fiche.flashcards.map(({ recto, verso, tag }) => ({ recto, verso, tag })),
    qcm: fiche.qcm.map(({ question, options, reponse_index, explication }) => ({
      question,
      options,
      reponse_index,
      explication,
    })),
  };

  const yamlText = YAML.stringify(frontmatter, { lineWidth: 0 }).trim();
  return `---\n${yamlText}\n---\n\n${fiche.body.trim()}\n`;
}
