export type AdmonitionType = 'definition' | 'auteur' | 'formule' | 'vigilance' | 'exemple';

export type ContentSegment =
  | { kind: 'markdown'; content: string }
  | { kind: 'admonition'; type: AdmonitionType; title: string; content: string };

export function slugifyHeading(text: string): string {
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

export function splitAdmonitions(markdown: string): ContentSegment[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const segments: ContentSegment[] = [];
  let mdBuffer: string[] = [];
  let activeAdm: { type: AdmonitionType; title: string; lines: string[] } | null = null;
  let inCodeFence = false;

  const flushMd = () => {
    const joined = mdBuffer.join('\n').trim();
    if (joined) {
      segments.push({ kind: 'markdown', content: joined });
    }
    mdBuffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      if (activeAdm) {
        activeAdm.lines.push(line);
      } else {
        mdBuffer.push(line);
      }
      continue;
    }

    if (!inCodeFence && !activeAdm) {
      const openMatch = trimmed.match(
        /^:::(definition|auteur|formule|vigilance|exemple)(?:\[([^\]]+)\]|(?:\s+(.*)))?$/,
      );
      if (openMatch) {
        flushMd();
        activeAdm = {
          type: openMatch[1] as AdmonitionType,
          title: (openMatch[2] ?? openMatch[3] ?? '').trim(),
          lines: [],
        };
        continue;
      }
    }

    if (!inCodeFence && activeAdm && trimmed === ':::') {
      segments.push({
        kind: 'admonition',
        type: activeAdm.type,
        title: activeAdm.title,
        content: activeAdm.lines.join('\n').trim(),
      });
      activeAdm = null;
      continue;
    }

    if (activeAdm) {
      activeAdm.lines.push(line);
    } else {
      mdBuffer.push(line);
    }
  }

  if (activeAdm) {
    segments.push({
      kind: 'admonition',
      type: activeAdm.type,
      title: activeAdm.title,
      content: activeAdm.lines.join('\n').trim(),
    });
  } else {
    flushMd();
  }

  return segments;
}

export interface MarkdownSection {
  id: string;
  title: string;
  markdown: string;
}

export function cleanHeadingTitle(raw: string): string {
  return raw
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\$+/g, '')
    .trim();
}

export function splitMarkdownBySections(markdown: string): {
  intro: string;
  sections: MarkdownSection[];
} {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const introLines: string[] = [];
  const sections: MarkdownSection[] = [];
  const seenSlugs = new Map<string, number>();

  let currentSection: { id: string; title: string; lines: string[] } | null = null;
  let inCodeFence = false;
  let inAdmonition = false;

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
    } else if (!inCodeFence) {
      if (!inAdmonition && /^:::(definition|auteur|formule|vigilance|exemple)/.test(trimmed)) {
        inAdmonition = true;
      } else if (inAdmonition && trimmed === ':::') {
        inAdmonition = false;
      }
    }

    if (!inCodeFence && !inAdmonition) {
      const h2Match = trimmed.match(/^##\s+(.+)$/);
      if (h2Match) {
        if (currentSection) {
          sections.push({
            id: currentSection.id,
            title: currentSection.title,
            markdown: currentSection.lines.join('\n').trim(),
          });
        }
        const title = cleanHeadingTitle(h2Match[1]);
        const baseSlug = slugifyHeading(title) || `section-${sections.length + 1}`;
        const count = seenSlugs.get(baseSlug) || 0;
        seenSlugs.set(baseSlug, count + 1);
        const id = count === 0 ? baseSlug : `${baseSlug}-${count + 1}`;
        currentSection = { id, title, lines: [] };
        continue;
      }
    }

    if (currentSection) {
      currentSection.lines.push(line);
    } else {
      introLines.push(line);
    }
  }

  if (currentSection) {
    sections.push({
      id: currentSection.id,
      title: currentSection.title,
      markdown: currentSection.lines.join('\n').trim(),
    });
  }

  return {
    intro: introLines.join('\n').trim(),
    sections,
  };
}
