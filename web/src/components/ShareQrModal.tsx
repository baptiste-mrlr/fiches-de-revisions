import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, Share2, X } from 'lucide-react';
import type { Fiche } from '../types';

interface ShareQrModalProps {
  open: boolean;
  onClose: () => void;
  fiche: Fiche;
  matiereNom: string;
  initialSectionId?: string | null;
}

export function ShareQrModal({
  open,
  onClose,
  fiche,
  matiereNom,
  initialSectionId,
}: ShareQrModalProps) {
  const level2Headings = useMemo(
    () => fiche.headings.filter((h) => h.level === 2),
    [fiche.headings],
  );

  const [selectedSection, setSelectedSection] = useState<string>(initialSectionId || '');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [pngUrl, setPngUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedSection(initialSectionId || '');
      setCopied(false);
    }
  }, [open, initialSectionId]);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    const route = `#/matiere/${fiche.matiere}/${fiche.slug}`;
    return selectedSection
      ? `${base}${route}?section=${encodeURIComponent(selectedSection)}`
      : `${base}${route}`;
  }, [fiche.matiere, fiche.slug, selectedSection]);

  useEffect(() => {
    if (!open || !shareUrl) return;
    let active = true;

    void Promise.all([
      QRCode.toString(shareUrl, {
        type: 'svg',
        margin: 1,
        width: 200,
        color: { dark: '#0f172a', light: '#ffffff' },
      }),
      QRCode.toDataURL(shareUrl, {
        margin: 2,
        width: 512,
        color: { dark: '#0f172a', light: '#ffffff' },
      }),
    ])
      .then(([svg, dataUrl]) => {
        if (!active) return;
        setSvgMarkup(svg);
        setPngUrl(dataUrl);
      })
      .catch(() => {
        if (!active) return;
        setSvgMarkup('');
        setPngUrl('');
      });

    return () => {
      active = false;
    };
  }, [open, shareUrl]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `${fiche.titre} — ${matiereNom}`,
        text: `Fiche de révision L3 MDO : ${fiche.titre}`,
        url: shareUrl,
      });
    } catch {
      // User cancelled share dialog
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Fiche de révision L3 MDO (${matiereNom}) — ${fiche.titre} : ${shareUrl}`,
  )}`;

  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-qr-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-slide-up max-h-[90dvh] w-full max-w-md overflow-x-hidden overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-2">
            <QrCode className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 id="share-qr-title" className="truncate text-base font-bold text-slate-900 dark:text-slate-50">
              Partager &amp; QR Code
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {level2Headings.length > 0 ? (
            <div className="space-y-1.5">
              <label
                htmlFor="share-section-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Cible du lien
              </label>
              <select
                id="share-section-select"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">Toute la fiche ({fiche.titre})</option>
                {level2Headings.map((h) => (
                  <option key={h.id} value={h.id}>
                    Chapitre : {h.text}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700">
            {svgMarkup ? (
              <div
                className="h-44 w-44 [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center text-xs text-slate-400">
                Génération du QR Code…
              </div>
            )}
            <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
              Scanne avec ton téléphone pour ouvrir instantanément cette fiche
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            <span className="block break-all font-mono">{shareUrl}</span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Lien copié !' : 'Copier le lien'}</span>
            </button>

            {pngUrl ? (
              <a
                href={pngUrl}
                download={`qr-${fiche.slug}.png`}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Télécharger QR</span>
              </a>
            ) : null}

            {typeof navigator !== 'undefined' && 'share' in navigator ? (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <Share2 className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                <span>Partager…</span>
              </button>
            ) : null}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
