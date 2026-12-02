import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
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

  if (error) {
    return (
      <div className="mermaid-container my-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        <p className="font-semibold">Schéma Mermaid indisponible ({error})</p>
        <pre className="mt-2 overflow-x-auto text-xs">{chart}</pre>
      </div>
    );
  }

  return (
    <div
      className="mermaid-container my-5 flex justify-center overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
      aria-label="Diagramme conceptuel"
    >
      {svg ? (
        <div className="max-w-full [&>svg]:h-auto [&>svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="py-6 text-xs text-slate-400">Chargement du schéma…</div>
      )}
    </div>
  );
}
