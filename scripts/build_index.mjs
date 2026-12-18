#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const requireFromWeb = createRequire(path.join(ROOT_DIR, 'web', 'package.json'));
const YAML = requireFromWeb('yaml');

const CONFIG_PATH = path.join(ROOT_DIR, 'config', 'matieres.json');
const FICHES_DIR = path.join(ROOT_DIR, 'content', 'fiches');
const OUTPUT_PATH = path.join(ROOT_DIR, 'web', 'src', 'generated', 'content-index.json');

export function slugifyHeading(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\$/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function walkMarkdownFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.md') && entry.name.toLowerCase() !== 'readme.md') {
      results.push(full);
    }
  }
  return results.sort();
}

function parseFrontmatterAndBody(raw, filePath) {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`Frontmatter YAML manquant ou mal délimité dans ${filePath}`);
  }
  const frontmatter = YAML.parse(match[1]);
  const body = match[2].trim();
  return { frontmatter, body };
}

function extractHeadingsAndValidation(body, filePath) {
  const lines = body.split('\n');
  const headings = [];
  const auteurs = [];
  const seenSlugs = new Map();
  let inCodeFence = false;
  let openAdmonition = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const admOpen = trimmed.match(/^:::(definition|auteur|formule|vigilance|exemple)(?:\s+(.*))?$/);
    if (admOpen) {
      if (openAdmonition) {
        throw new Error(
          `Encart ":::${openAdmonition.type}" non refermé avant ":::${admOpen[1]}" (ligne ${i + 1}) dans ${filePath}`,
        );
      }
      openAdmonition = { type: admOpen[1], title: (admOpen[2] || '').trim(), line: i + 1, lines: [] };
      if (admOpen[1] === 'auteur' && openAdmonition.title) {
        auteurs.push(openAdmonition.title);
      }
      continue;
    }

    if (trimmed === ':::') {
      if (!openAdmonition) {
        throw new Error(`Fermeture ":::" orpheline à la ligne ${i + 1} dans ${filePath}`);
      }
      if (openAdmonition.type === 'auteur') {
        const boldAuthors = openAdmonition.lines
          .join('\n')
          .match(/\*\*([^*]{3,90})\*\*/g);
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

  if (openAdmonition) {
    throw new Error(
      `Encart ":::${openAdmonition.type}" ouvert à la ligne ${openAdmonition.line} jamais refermé dans ${filePath}`,
    );
  }

  return { headings, auteurs: [...new Set(auteurs)] };
}

function buildPlainSearchText(frontmatter, body) {
  const parts = [
    frontmatter.titre,
    frontmatter.chapitre,
    ...(frontmatter.mots_cles || []),
    body
      .replace(/```mermaid[\s\S]*?```/g, ' ')
      .replace(/:::(definition|auteur|formule|vigilance|exemple)/g, ' ')
      .replace(/:::/g, ' ')
      .replace(/[#*_`>|]/g, ' ')
      .replace(/\s+/g, ' '),
    ...(frontmatter.flashcards || []).flatMap((c) => [c.recto, c.verso, c.tag]),
    ...(frontmatter.qcm || []).flatMap((q) => [q.question, ...(q.options || []), q.explication]),
  ];
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

function validateFiche(frontmatter, body, filePath, validMatieres, seenIds) {
  const required = ['id', 'titre', 'matiere', 'chapitre', 'date_maj', 'duree_lecture', 'mots_cles', 'statut'];
  for (const field of required) {
    if (frontmatter[field] === undefined || frontmatter[field] === null || frontmatter[field] === '') {
      throw new Error(`Champ obligatoire "${field}" absent dans ${filePath}`);
    }
  }

  if (seenIds.has(frontmatter.id)) {
    throw new Error(`Identifiant dupliqué "${frontmatter.id}" dans ${filePath}`);
  }
  seenIds.add(frontmatter.id);

  if (!validMatieres.has(frontmatter.matiere)) {
    throw new Error(
      `Matière inconnue "${frontmatter.matiere}" dans ${filePath}. Valeurs attendues : ${[...validMatieres].join(', ')}`,
    );
  }

  if (!['publie', 'brouillon'].includes(frontmatter.statut)) {
    throw new Error(`Statut invalide "${frontmatter.statut}" dans ${filePath} (attendu: "publie" ou "brouillon")`);
  }

  if (!Array.isArray(frontmatter.mots_cles) || frontmatter.mots_cles.length === 0) {
    throw new Error(`mots_cles doit être une liste non vide dans ${filePath}`);
  }

  if (!Array.isArray(frontmatter.flashcards) || frontmatter.flashcards.length < 8) {
    throw new Error(
      `Nombre insuffisant de flashcards dans ${filePath} (${frontmatter.flashcards?.length ?? 0}/8 minimum)`,
    );
  }
  frontmatter.flashcards.forEach((fc, idx) => {
    if (!fc?.recto || !fc?.verso || !fc?.tag) {
      throw new Error(`Flashcard #${idx + 1} incomplète (recto, verso, tag requis) dans ${filePath}`);
    }
  });

  if (!Array.isArray(frontmatter.qcm) || frontmatter.qcm.length < 6) {
    throw new Error(
      `Nombre insuffisant de questions QCM dans ${filePath} (${frontmatter.qcm?.length ?? 0}/6 minimum)`,
    );
  }
  frontmatter.qcm.forEach((q, idx) => {
    if (
      !q?.question ||
      !Array.isArray(q?.options) ||
      q.options.length < 2 ||
      typeof q.reponse_index !== 'number' ||
      q.reponse_index < 0 ||
      q.reponse_index >= q.options.length ||
      !q?.explication
    ) {
      throw new Error(`Question QCM #${idx + 1} invalide dans ${filePath}`);
    }
  });

  if (!/##\s+L'essentiel en 5 points/i.test(body)) {
    throw new Error(`Section "## L'essentiel en 5 points" manquante dans ${filePath}`);
  }
}

function main() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Fichier de configuration introuvable : ${CONFIG_PATH}`);
  }

  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  const validMatieres = new Set(config.matieres.map((m) => m.slug));
  const seenIds = new Set();

  const mdFiles = walkMarkdownFiles(FICHES_DIR);
  const fiches = [];

  for (const filePath of mdFiles) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');
    const { frontmatter, body } = parseFrontmatterAndBody(raw, relPath);
    validateFiche(frontmatter, body, relPath, validMatieres, seenIds);
    const { headings, auteurs } = extractHeadingsAndValidation(body, relPath);
    const slug = path.basename(filePath, '.md');

    fiches.push({
      id: String(frontmatter.id),
      slug,
      sourcePath: relPath,
      titre: String(frontmatter.titre),
      matiere: String(frontmatter.matiere),
      chapitre: String(frontmatter.chapitre),
      date_maj: String(frontmatter.date_maj),
      duree_lecture: Number(frontmatter.duree_lecture),
      mots_cles: frontmatter.mots_cles.map(String),
      statut: String(frontmatter.statut),
      auteurs,
      headings,
      flashcards: frontmatter.flashcards.map((fc, index) => ({
        id: `${frontmatter.id}-fc-${index + 1}`,
        recto: String(fc.recto),
        verso: String(fc.verso),
        tag: String(fc.tag),
      })),
      qcm: frontmatter.qcm.map((q, index) => ({
        id: `${frontmatter.id}-q-${index + 1}`,
        question: String(q.question),
        options: q.options.map(String),
        reponse_index: Number(q.reponse_index),
        explication: String(q.explication),
      })),
      ...(Array.isArray(frontmatter.ressources)
        ? {
            ressources: frontmatter.ressources
              .filter(
                (r) =>
                  r &&
                  typeof r === 'object' &&
                  typeof r.titre === 'string' &&
                  r.titre.trim() &&
                  typeof r.url === 'string' &&
                  /^https?:\/\//i.test(r.url.trim()),
              )
              .slice(0, 40)
              .map((r, index) => {
                const validTypes = ['moodle', 'drive', 'video', 'article', 'annale', 'autre'];
                const type = validTypes.includes(String(r.type)) ? String(r.type) : 'autre';
                return {
                  id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `${frontmatter.id}-res-${index + 1}`,
                  titre: r.titre.trim(),
                  url: r.url.trim(),
                  type,
                  ...(typeof r.description === 'string' && r.description.trim()
                    ? { description: r.description.trim() }
                    : {}),
                };
              }),
          }
        : {}),
      body,
      searchText: buildPlainSearchText(frontmatter, body),
    });
  }

  fiches.sort((a, b) => a.matiere.localeCompare(b.matiere) || a.chapitre.localeCompare(b.chapitre));

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  const payload = {
    generatedAt: new Date().toISOString(),
    projet: config.projet,
    ues: config.ues,
    matieres: config.matieres,
    fiches,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(
    `[build_index] Index généré avec succès : ${config.matieres.length} matières, ${fiches.length} fiche(s) validée(s) -> ${path.relative(ROOT_DIR, OUTPUT_PATH)}`,
  );
}

try {
  main();
} catch (error) {
  console.error(`[build_index] ERREUR : ${error.message}`);
  process.exit(1);
}
