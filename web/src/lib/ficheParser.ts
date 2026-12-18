import YAML from 'yaml';
import type { Fiche, FicheResource, Flashcard, HeadingItem, QcmQuestion, ResourceKind } from '../types';
import { slugifyHeading } from './admonitions';

const VALID_RESOURCE_KINDS = new Set<ResourceKind>([
  'moodle',
  'drive',
  'video',
  'article',
  'annale',
  'autre',
]);

export function sanitizeFicheResources(raw: unknown, ficheId: string): FicheResource[] {
  if (!Array.isArray(raw)) return [];
  const out: FicheResource[] = [];
  for (let i = 0; i < raw.length && out.length < 40; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const titre = typeof obj.titre === 'string' ? obj.titre.trim().slice(0, 140) : '';
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';
    if (!titre || !/^https?:\/\//i.test(url)) continue;
    const rawType = typeof obj.type === 'string' ? obj.type.trim().toLowerCase() : 'autre';
    const type: ResourceKind = VALID_RESOURCE_KINDS.has(rawType as ResourceKind)
      ? (rawType as ResourceKind)
      : 'autre';
    const description =
      typeof obj.description === 'string' && obj.description.trim()
        ? obj.description.trim().slice(0, 260)
        : undefined;
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim().slice(0, 120)
        : `${ficheId}-res-${i + 1}`;
    out.push({
      id,
      titre,
      url,
      type,
      ...(description ? { description } : {}),
    });
  }
  return out;
}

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
    ...(fiche.ressources && fiche.ressources.length > 0
      ? {
          ressources: sanitizeFicheResources(fiche.ressources, fiche.id).map((r) => ({
            titre: r.titre,
            url: r.url,
            type: r.type,
            ...(r.description ? { description: r.description } : {}),
          })),
        }
      : {}),
  };

  const yamlText = YAML.stringify(frontmatter, { lineWidth: 0 }).trim();
  return `---\n${yamlText}\n---\n\n${fiche.body.trim()}\n`;
}

export function parseMarkdownToFicheDraft(
  rawMarkdown: string,
  fallbackMatiereSlug = 'financement-investissement',
): Fiche {
  const normalized = rawMarkdown.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  let meta: Record<string, unknown> = {};
  let body = normalized.trim();

  if (fmMatch) {
    try {
      const parsed = YAML.parse(fmMatch[1]);
      if (parsed && typeof parsed === 'object') {
        meta = parsed as Record<string, unknown>;
      }
    } catch {
      throw new Error('Le frontmatter YAML de ce fichier .md contient une erreur de syntaxe.');
    }
    body = fmMatch[2].trim();
  }

  const rawTitle =
    typeof meta.titre === 'string' && meta.titre.trim()
      ? meta.titre.trim()
      : body.match(/^#\s+(.+)$/m)?.[1]?.trim() || 'Fiche importée';

  const matiere =
    typeof meta.matiere === 'string' && meta.matiere.trim()
      ? meta.matiere.trim()
      : fallbackMatiereSlug;

  const rawSlug =
    typeof meta.id === 'string' && meta.id.includes('-')
      ? slugifyHeading(meta.id)
      : slugifyHeading(rawTitle) || `fiche-${Date.now()}`;

  const slug = slugifyHeading(rawTitle) || rawSlug;
  const id = typeof meta.id === 'string' && meta.id.trim() ? meta.id.trim() : `${matiere}-${slug}`;

  const flashcards: Flashcard[] = Array.isArray(meta.flashcards)
    ? meta.flashcards
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .map((c, idx) => ({
          id: `${id}-fc-${idx + 1}`,
          recto: typeof c.recto === 'string' ? c.recto : '',
          verso: typeof c.verso === 'string' ? c.verso : '',
          tag: typeof c.tag === 'string' && c.tag.trim() ? c.tag.trim() : 'Notion',
        }))
        .filter((c) => c.recto.trim() || c.verso.trim())
    : [];

  const qcm: QcmQuestion[] = Array.isArray(meta.qcm)
    ? meta.qcm
        .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
        .map((q, idx) => ({
          id: `${id}-q-${idx + 1}`,
          question: typeof q.question === 'string' ? q.question : '',
          options: Array.isArray(q.options)
            ? q.options.map((o) => String(o ?? '')).slice(0, 6)
            : ['', '', '', ''],
          reponse_index: Number(q.reponse_index) || 0,
          explication: typeof q.explication === 'string' ? q.explication : '',
        }))
        .filter((q) => q.question.trim())
    : [];

  const mots_cles = Array.isArray(meta.mots_cles)
    ? meta.mots_cles.map((k) => String(k).trim()).filter(Boolean)
    : [];

  const { headings, auteurs } = extractHeadingsAndAuthors(body);
  const searchText = buildPlainSearchText({
    titre: rawTitle,
    chapitre: typeof meta.chapitre === 'string' ? meta.chapitre : 'Chapitre',
    mots_cles,
    body,
    flashcards,
    qcm,
  });

  const ressources = sanitizeFicheResources(meta.ressources, id);

  return {
    id,
    slug,
    sourcePath: `content/fiches/${matiere}/${slug}.md`,
    titre: rawTitle,
    matiere,
    chapitre: typeof meta.chapitre === 'string' && meta.chapitre.trim() ? meta.chapitre.trim() : 'Chapitre 1',
    date_maj:
      typeof meta.date_maj === 'string' && meta.date_maj.trim()
        ? meta.date_maj.trim()
        : new Date().toISOString().slice(0, 10),
    duree_lecture: Math.max(1, Number(meta.duree_lecture) || 10),
    mots_cles,
    statut: meta.statut === 'brouillon' ? 'brouillon' : 'publie',
    auteurs,
    headings,
    flashcards,
    qcm,
    ...(ressources.length > 0 ? { ressources } : {}),
    body,
    searchText,
    isCustom: true,
  };
}
