import { Children, isValidElement, memo, useEffect, useRef, useState, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {
  AlertTriangle,
  BookMarked,
  Calculator,
  Check,
  Copy,
  Landmark,
  Lightbulb,
  type LucideIcon,
} from 'lucide-react';
import type { PersonalHighlight } from '../types';
import { slugifyHeading, splitAdmonitions, type AdmonitionType } from '../lib/admonitions';
import { MermaidDiagram } from './MermaidDiagram';

interface AdmonitionStyle {
  label: string;
  Icon: LucideIcon;
  container: string;
  headerText: string;
  badgeBg: string;
}

const ADMONITION_STYLES: Record<AdmonitionType, AdmonitionStyle> = {
  definition: {
    label: 'Définition',
    Icon: BookMarked,
    container:
      'border-blue-200 border-l-blue-600 bg-blue-50/70 dark:border-blue-900/60 dark:border-l-blue-400 dark:bg-blue-950/30',
    headerText: 'text-blue-900 dark:text-blue-200',
    badgeBg: 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200',
  },
  auteur: {
    label: 'Auteur / Jurisprudence',
    Icon: Landmark,
    container:
      'border-purple-200 border-l-purple-600 bg-purple-50/70 dark:border-purple-900/60 dark:border-l-purple-400 dark:bg-purple-950/30',
    headerText: 'text-purple-900 dark:text-purple-200',
    badgeBg: 'bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200',
  },
  formule: {
    label: 'Formule & Calcul',
    Icon: Calculator,
    container:
      'border-emerald-200 border-l-emerald-600 bg-emerald-50/70 dark:border-emerald-900/60 dark:border-l-emerald-400 dark:bg-emerald-950/30',
    headerText: 'text-emerald-900 dark:text-emerald-200',
    badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
  },
  vigilance: {
    label: 'Point de vigilance',
    Icon: AlertTriangle,
    container:
      'border-amber-200 border-l-amber-600 bg-amber-50/80 dark:border-amber-900/60 dark:border-l-amber-400 dark:bg-amber-950/30',
    headerText: 'text-amber-950 dark:text-amber-200',
    badgeBg: 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200',
  },
  exemple: {
    label: 'Cas pratique / Exemple',
    Icon: Lightbulb,
    container:
      'border-slate-200 border-l-slate-700 bg-slate-100/80 dark:border-slate-800 dark:border-l-slate-400 dark:bg-slate-900/80',
    headerText: 'text-slate-900 dark:text-slate-100',
    badgeBg: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  },
};

function CopyAdmonitionButton({ title, content }: { title: string; content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const clean = `${title ? `${title}\n` : ''}${content
      .replace(/^\s*[-*]\s+/gm, '• ')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .trim()}`;
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Copié' : 'Copier cet encart'}
      className="no-print ml-auto inline-flex items-center gap-1 rounded-lg border border-black/10 bg-white/75 px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-white dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Copié
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" aria-hidden="true" />
          Copier
        </>
      )}
    </button>
  );
}

function extractPlainText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractPlainText).join('');
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return '';
}

function createMarkdownComponents(headingCounts: Map<string, number>): Components {
  const nextHeadingId = (children: ReactNode) => {
    const raw = extractPlainText(children);
    const base = slugifyHeading(raw) || 'section';
    const count = headingCounts.get(base) ?? 0;
    headingCounts.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  return {
    h2: ({ children }) => {
      const id = nextHeadingId(children);
      return (
        <h2
          id={id}
          className="mt-9 mb-4 border-b border-slate-200 pb-2 text-xl font-bold tracking-tight text-slate-900 first:mt-0 dark:border-slate-800 dark:text-slate-50"
        >
          {children}
        </h2>
      );
    },
    h3: ({ children }) => {
      const id = nextHeadingId(children);
      return (
        <h3 id={id} className="mt-6 mb-2.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
          {children}
        </h3>
      );
    },
    h4: ({ children }) => {
      const id = nextHeadingId(children);
      return (
        <h4 id={id} className="mt-4 mb-2 text-base font-semibold text-slate-800 dark:text-slate-200">
          {children}
        </h4>
      );
    },
    p: ({ children }) => <p className="my-3 leading-relaxed text-slate-700 dark:text-slate-300">{children}</p>,
    ul: ({ children }) => (
      <ul className="my-3 list-disc space-y-1.5 pl-6 text-slate-700 dark:text-slate-300">{children}</ul>
    ),
    ol: ({ children }) => (
      <ol className="my-3 list-decimal space-y-1.5 pl-6 text-slate-700 dark:text-slate-300">{children}</ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    blockquote: ({ children }) => (
      <blockquote className="my-4 border-l-4 border-indigo-400 bg-indigo-50/50 py-2 pr-4 pl-4 text-sm text-slate-700 dark:border-indigo-500 dark:bg-indigo-950/30 dark:text-slate-300">
        {children}
      </blockquote>
    ),
    table: ({ children }) => (
      <div tabIndex={0} role="region" aria-label="Tableau du cours" className="table-wrapper">
        <table className="min-w-full text-left">{children}</table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-slate-100 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:bg-slate-800 dark:text-slate-200">
        {children}
      </thead>
    ),
    tbody: ({ children }) => (
      <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900/60">
        {children}
      </tbody>
    ),
    th: ({ children }) => (
      <th className="border-b border-slate-200 px-3.5 py-2.5 whitespace-nowrap dark:border-slate-700">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="px-3.5 py-2.5 align-top text-slate-700 dark:text-slate-300">{children}</td>
    ),
    code: ({ className, children, ...props }) => {
      const match = /language-([\w-]+)/.exec(className || '');
      const lang = match?.[1]?.toLowerCase();
      const rawCode = Children.toArray(children).join('').replace(/\n$/, '');

      if (lang === 'mermaid') {
        return <MermaidDiagram chart={rawCode} />;
      }

      const isBlock = Boolean(match) || rawCode.includes('\n');
      if (isBlock) {
        return (
          <pre className="my-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs leading-relaxed text-slate-100 dark:border-slate-800">
            <code className={className} {...props}>
              {children}
            </code>
          </pre>
        );
      }

      return (
        <code
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
          {...props}
        >
          {children}
        </code>
      );
    },
    pre: ({ children }) => <>{children}</>,
    hr: () => <hr className="my-7 border-slate-200 dark:border-slate-800" />,
  };
}

function unwrapHighlights(root: HTMLElement): void {
  const existing = root.querySelectorAll('mark[data-revisel3-hl]');
  existing.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
  });
  root.normalize();
}

function applyHighlightsToDom(root: HTMLElement, highlights: PersonalHighlight[]): void {
  unwrapHighlights(root);
  if (highlights.length === 0) return;

  const blocks = root.querySelectorAll('p, li, td, blockquote');
  blocks.forEach((block) => {
    for (const hl of highlights) {
      const needle = hl.text.replace(/\s+/g, ' ').trim();
      if (needle.length < 4) continue;

      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const el = node.parentElement;
          if (!el) return NodeFilter.FILTER_REJECT;
          if (el.closest('.katex, pre, code, .mermaid-container, button, mark[data-revisel3-hl]')) {
            return NodeFilter.FILTER_REJECT;
          }
          return node.nodeValue && node.nodeValue.trim().length > 0
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_SKIP;
        },
      });

      const textNodes: Text[] = [];
      let current = walker.nextNode();
      while (current) {
        textNodes.push(current as Text);
        current = walker.nextNode();
      }

      for (const tNode of textNodes) {
        const val = tNode.nodeValue ?? '';
        const idx = val.indexOf(needle);
        if (idx === -1) continue;

        const range = document.createRange();
        range.setStart(tNode, idx);
        range.setEnd(tNode, idx + needle.length);

        const mark = document.createElement('mark');
        mark.setAttribute('data-revisel3-hl', hl.color);
        mark.title = hl.comment ? `Note : ${hl.comment}` : 'Passage surligné';
        try {
          range.surroundContents(mark);
        } catch {
          // Ignore edge cases spanning across elements
        }
        break;
      }
    }
  });
}

interface RichMarkdownProps {
  markdown: string;
  highlights?: PersonalHighlight[];
  textScale?: 'sm' | 'md' | 'lg';
}

export const RichMarkdown = memo(function RichMarkdown({
  markdown,
  highlights = [],
  textScale = 'md',
}: RichMarkdownProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const segments = splitAdmonitions(markdown);
  const headingCounts = new Map<string, number>();
  const components = createMarkdownComponents(headingCounts);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    applyHighlightsToDom(el, highlights);
  }, [markdown, highlights]);

  return (
    <div ref={containerRef} data-scale={textScale} className="fiche-prose">
      {segments.map((seg, idx) => {
        if (seg.kind === 'markdown') {
          return (
            <ReactMarkdown
              key={idx}
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={components}
            >
              {seg.content}
            </ReactMarkdown>
          );
        }

        const style = ADMONITION_STYLES[seg.type];
        const Icon = style.Icon;
        const canCopy = seg.type === 'definition' || seg.type === 'formule';

        return (
          <aside
            key={idx}
            className={`admonition-card print-avoid-break my-5 rounded-xl border border-l-4 p-4 sm:p-5 ${style.container}`}
          >
            <div className={`mb-2.5 flex flex-wrap items-center gap-2 ${style.headerText}`}>
              <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${style.badgeBg}`}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {style.label}
              </span>
              {seg.title ? (
                <span className="text-sm font-bold sm:text-base">
                  <InlineMarkdown content={seg.title} />
                </span>
              ) : null}
              {canCopy ? <CopyAdmonitionButton title={seg.title} content={seg.content} /> : null}
            </div>
            <div className="text-sm sm:text-[0.95rem] [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex]}
                components={components}
              >
                {seg.content}
              </ReactMarkdown>
            </div>
          </aside>
        );
      })}
    </div>
  );
});

export function InlineMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        p: ({ children }) => <span>{children}</span>,
        code: ({ children }) => (
          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.88em] dark:bg-slate-800">
            {children}
          </code>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
