import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useResolvedColorScheme } from '../lib/theme';

interface MermaidDiagramProps {
  chart: string;
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const rawId = useId();
  const safeId = `mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const scheme = useResolvedColorScheme();
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);

  useEffect(() => {
    let cancelled = false;

    async function renderChart() {
      try {
        mermaid.initialize({
          startOnLoad: false,
          theme: scheme === 'dark' ? 'dark' : 'neutral',
          securityLevel: 'strict',
          fontFamily: 'inherit',
        });

        const { svg: renderedSvg } = await mermaid.render(`${safeId}-${scheme}`, chart.trim());
        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Erreur de rendu Mermaid');
        }
      }
    }

    renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart, safeId, scheme]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  if (error) {
    return (
      <div className="mermaid-container my-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        <p className="font-semibold">Schéma Mermaid indisponible ({error})</p>
        <pre className="mt-2 overflow-x-auto text-xs">{chart}</pre>
      </div>
    );
  }

  return (
    <>
      <div
        className="mermaid-container relative my-5 rounded-xl border border-slate-200 bg-white p-3 pt-10 shadow-xs sm:p-4 sm:pt-4 dark:border-slate-800 dark:bg-slate-900/70"
        aria-label="Diagramme conceptuel"
      >
        {svg ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Agrandir le schéma"
            className="no-print absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            Agrandir
          </button>
        ) : null}

        <div className="flex justify-center overflow-x-auto">
          {svg ? (
            <div
              className="max-w-full [&>svg]:h-auto [&>svg]:max-w-full"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <div className="py-6 text-xs text-slate-400">Chargement du schéma…</div>
          )}
        </div>
      </div>

      {expanded && svg ? (
        <div
          className="no-print fixed inset-0 z-[75] flex flex-col bg-slate-950/85 p-3 sm:p-6 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Vue agrandie du schéma"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpanded(false);
          }}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-white">
            <span className="text-xs font-semibold sm:text-sm">
              Schéma agrandi — fais glisser pour explorer
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                aria-label="Dézoomer"
                className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoomPct(100)}
                className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/25"
              >
                {zoomPct}%
              </button>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(250, z + 25))}
                aria-label="Zoomer"
                className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Fermer la vue agrandie"
                className="ml-1 rounded-xl bg-white/15 p-2 text-white hover:bg-white/25"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <div
              className="origin-top-left transition-transform duration-150 [&>svg]:h-auto [&>svg]:min-w-[680px]"
              style={{
                width: `${zoomPct}%`,
                minWidth: `${Math.round((680 * zoomPct) / 100)}px`,
              }}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
