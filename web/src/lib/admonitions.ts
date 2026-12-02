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
