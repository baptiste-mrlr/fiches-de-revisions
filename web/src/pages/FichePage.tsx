import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronDown,
  Clock,
  Layers,
  ListTree,
  Printer,
} from 'lucide-react';
import type {
  ContentIndex,
  FicheStatutRevision,
  FlashcardStatut,
  QcmBestScore,
} from '../types';
import { InlineMarkdown, RichMarkdown } from '../components/RichMarkdown';
import { FlashcardsDeck } from '../components/FlashcardsDeck';
import { QuizRunner } from '../components/QuizRunner';

interface FichePageProps {
  index: ContentIndex;
  getFicheStatus: (ficheId: string) => FicheStatutRevision;
  setFicheStatus: (ficheId: string, status: FicheStatutRevision) => void;
  flashcardStatus: Record<string, FlashcardStatut>;
  setFlashcardStatus: (cardId: string, status: FlashcardStatut) => void;
  qcmScores: Record<string, QcmBestScore>;
  onRecordQcmScore: (ficheId: string, score: number, total: number) => void;
}

type TabKey = 'cours' | 'flashcards' | 'qcm';

export function FichePage({
  index,
  getFicheStatus,
  setFicheStatus,
  flashcardStatus,
  setFlashcardStatus,
  qcmScores,
  onRecordQcmScore,
}: FichePageProps) {
  const { matiereSlug, ficheSlug } = useParams();
  const matiere = index.matieres.find((m) => m.slug === matiereSlug);
  const fiche = index.fiches.find((f) => f.matiere === matiereSlug && f.slug === ficheSlug);

  const [activeTab, setActiveTab] = useState<TabKey>('cours');
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const [includeExtrasInPrint, setIncludeExtrasInPrint] = useState<boolean>(false);

  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({
    cours: null,
    flashcards: null,
    qcm: null,
  });
  const panelRefs = useRef<Record<TabKey, HTMLDivElement | null>>({
    cours: null,
    flashcards: null,
    qcm: null,
  });

  // Reset to Cours tab when changing fiche
  useEffect(() => {
    setActiveTab('cours');
    if (fiche?.headings[0]) {
      setActiveHeadingId(fiche.headings[0].id);
    }
  }, [fiche?.id]);

  // Scroll spy for interactive TOC
  useEffect(() => {
    if (!fiche || activeTab !== 'cours') return;
    const ids = fiche.headings.map((h) => h.id);
    if (ids.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveHeadingId(visible.target.id);
        }
      },
      { rootMargin: '-90px 0px -65% 0px', threshold: 0.1 },
    );

    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [fiche, activeTab]);

  // Sync hidden="until-found" find-in-page reveal with React activeTab
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    (['cours', 'flashcards', 'qcm'] as TabKey[]).forEach((key) => {
      const panel = panelRefs.current[key];
      if (!panel) return;
      const onBeforeMatch = () => setActiveTab(key);
      panel.addEventListener('beforematch', onBeforeMatch);
      cleanups.push(() => panel.removeEventListener('beforematch', onBeforeMatch));
    });
    return () => cleanups.forEach((fn) => fn());
  }, [fiche?.id]);

  // Ensure selected tab scrolls cleanly into view when overflowing on narrow screens
  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTab]);

  if (!matiere || !fiche) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-base font-semibold">Fiche introuvable.</p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour au tableau de bord
        </Link>
      </div>
    );
  }

  const currentStatus = getFicheStatus(fiche.id);

  const selectTab = (key: TabKey) => {
    setActiveTab(key);
  };

  return (
    <div className="space-y-6">
      {/* En-tête réservé à l'impression A4 */}
      <div className="print-only-header">
        <span>
          <strong>Fiches de révisions L3 MDO</strong> · {matiere.nom} · {fiche.chapitre}
        </span>
        <span>{fiche.titre}</span>
      </div>

      {/* Fil d'Ariane + Barre d'actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/matiere/${matiere.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {matiere.nomCourt}
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={includeExtrasInPrint}
              onChange={(e) => setIncludeExtrasInPrint(e.target.checked)}
              className="rounded border-slate-300"
            />
            Inclure Flashcards &amp; QCM dans le PDF
          </label>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Imprimer / PDF
          </button>
        </div>
      </div>

      {/* En-tête de la fiche */}
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
              {matiere.nom} · {fiche.chapitre}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              {fiche.titre}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {fiche.duree_lecture} min de lecture
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Mis à jour le {fiche.date_maj}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {fiche.mots_cles.map((kw) => (
                <span
                  key={kw}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>

          <div className="no-print flex flex-col gap-1.5 sm:min-w-[200px]">
            <label
              htmlFor="fiche-statut-select"
              className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400"
            >
              Statut de révision
            </label>
            <select
              id="fiche-statut-select"
              value={currentStatus}
              onChange={(e) => setFicheStatus(fiche.id, e.target.value as FicheStatutRevision)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="a_voir">À voir</option>
              <option value="en_cours">En cours de révision</option>
              <option value="maitrisee">Maîtrisée ✓</option>
            </select>
          </div>
        </div>
      </header>

      {/* Barre d'onglets (Cours / Flashcards / QCM) */}
      <div className="no-print border-b border-slate-200 dark:border-slate-800">
        <div
          {...({ focusgroup: 'tablist nomemory' } as Record<string, string>)}
          role="tablist"
          aria-label="Modes de révision de la fiche"
          className="gap-1"
        >
          <button
            ref={(el) => {
              tabRefs.current.cours = el;
            }}
            type="button"
            role="tab"
            id="tab-cours"
            aria-selected={activeTab === 'cours'}
            {...(activeTab === 'cours' ? ({ focusgroupstart: '' } as Record<string, string>) : {})}
            onClick={() => selectTab('cours')}
            onFocus={() => selectTab('cours')}
            className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap text-slate-600 transition hover:text-slate-900 aria-selected:text-indigo-600 dark:text-slate-400 dark:hover:text-slate-100 dark:aria-selected:text-indigo-400"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Fiche de cours
          </button>

          <button
            ref={(el) => {
              tabRefs.current.flashcards = el;
            }}
            type="button"
            role="tab"
            id="tab-flashcards"
            aria-selected={activeTab === 'flashcards'}
            {...(activeTab === 'flashcards' ? ({ focusgroupstart: '' } as Record<string, string>) : {})}
            onClick={() => selectTab('flashcards')}
            onFocus={() => selectTab('flashcards')}
            className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap text-slate-600 transition hover:text-slate-900 aria-selected:text-indigo-600 dark:text-slate-400 dark:hover:text-slate-100 dark:aria-selected:text-indigo-400"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            Flashcards ({fiche.flashcards.length})
          </button>

          <button
            ref={(el) => {
              tabRefs.current.qcm = el;
            }}
            type="button"
            role="tab"
            id="tab-qcm"
            aria-selected={activeTab === 'qcm'}
            {...(activeTab === 'qcm' ? ({ focusgroupstart: '' } as Record<string, string>) : {})}
            onClick={() => selectTab('qcm')}
            onFocus={() => selectTab('qcm')}
            className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap text-slate-600 transition hover:text-slate-900 aria-selected:text-indigo-600 dark:text-slate-400 dark:hover:text-slate-100 dark:aria-selected:text-indigo-400"
          >
            <CheckSquare className="h-4 w-4" aria-hidden="true" />
            QCM Partiel ({fiche.qcm.length})
          </button>
        </div>
      </div>

      {/* Panneau 1 : Cours + Sommaire latéral */}
      <div
        ref={(el) => {
          panelRefs.current.cours = el;
        }}
        role="tabpanel"
        aria-labelledby="tab-cours"
        tabIndex={activeTab === 'cours' ? 0 : undefined}
        hidden={activeTab === 'cours' ? undefined : ('until-found' as unknown as boolean)}
        className="print-show-panel"
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 space-y-6">
            {/* Sommaire repliable mobile */}
            {fiche.headings.length > 0 ? (
              <details className="no-print rounded-xl border border-slate-200 bg-white p-3.5 lg:hidden dark:border-slate-800 dark:bg-slate-900">
                <summary className="flex cursor-pointer items-center justify-between text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <span className="inline-flex items-center gap-2">
                    <ListTree className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    Sommaire de la fiche
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </summary>
                <nav aria-label="Sommaire mobile" className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  {fiche.headings.map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`block rounded-lg py-1 text-xs transition hover:text-indigo-600 dark:hover:text-indigo-400 ${
                        h.level === 2 ? 'font-semibold text-slate-800 dark:text-slate-200' : 'pl-3 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </details>
            ) : null}

            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900 print:border-0 print:p-0 print:shadow-none">
              <RichMarkdown markdown={fiche.body} />
            </article>
          </div>

          {/* Sommaire interactif latéral sur PC */}
          {fiche.headings.length > 0 ? (
            <aside className="no-print hidden lg:block">
              <div className="sticky top-22 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  <ListTree className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  Sommaire
                </p>
                <nav aria-label="Sommaire de la fiche" className="max-h-[70vh] space-y-1 overflow-y-auto pr-1">
                  {fiche.headings.map((h) => {
                    const isActive = activeHeadingId === h.id;
                    return (
                      <a
                        key={h.id}
                        href={`#${h.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          setActiveHeadingId(h.id);
                          document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className={`block rounded-lg px-2.5 py-1.5 text-xs leading-snug transition ${
                          h.level === 3 ? 'pl-5' : h.level === 4 ? 'pl-7' : 'font-medium'
                        } ${
                          isActive
                            ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                        }`}
                      >
                        {h.text}
                      </a>
                    );
                  })}
                </nav>
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {/* Panneau 2 : Flashcards */}
      <div
        ref={(el) => {
          panelRefs.current.flashcards = el;
        }}
        role="tabpanel"
        aria-labelledby="tab-flashcards"
        tabIndex={activeTab === 'flashcards' ? 0 : undefined}
        hidden={activeTab === 'flashcards' ? undefined : ('until-found' as unknown as boolean)}
        className="no-print"
      >
        <div className="mx-auto max-w-3xl">
          <FlashcardsDeck
            cards={fiche.flashcards}
            flashcardStatus={flashcardStatus}
            onSetStatus={setFlashcardStatus}
          />
        </div>
      </div>

      {/* Panneau 3 : QCM */}
      <div
        ref={(el) => {
          panelRefs.current.qcm = el;
        }}
        role="tabpanel"
        aria-labelledby="tab-qcm"
        tabIndex={activeTab === 'qcm' ? 0 : undefined}
        hidden={activeTab === 'qcm' ? undefined : ('until-found' as unknown as boolean)}
        className="no-print"
      >
        <div className="mx-auto max-w-3xl">
          <QuizRunner
            ficheId={fiche.id}
            questions={fiche.qcm}
            bestScore={qcmScores[fiche.id]}
            onComplete={(score, total) => onRecordQcmScore(fiche.id, score, total)}
          />
        </div>
      </div>

      {/* Section imprimable optionnelle : Flashcards + QCM & Corrigé */}
      {includeExtrasInPrint ? (
        <section className="print-only-revision mt-8 border-t-2 border-slate-300 pt-6">
          <h2 className="mb-4 text-lg font-bold">Annexe d'entraînement — Flashcards &amp; QCM</h2>

          <h3 className="mb-2 text-base font-semibold">Flashcards ({fiche.flashcards.length})</h3>
          <div className="space-y-2.5">
            {fiche.flashcards.map((fc, i) => (
              <div key={fc.id} className="print-avoid-break rounded-lg border border-slate-300 p-3 text-sm">
                <p className="font-semibold">
                  [{fc.tag}] Q{i + 1} : <InlineMarkdown content={fc.recto} />
                </p>
                <p className="mt-1 text-slate-700">
                  <strong>Réponse :</strong> <InlineMarkdown content={fc.verso} />
                </p>
              </div>
            ))}
          </div>

          <h3 className="mt-6 mb-2 text-base font-semibold">QCM &amp; Corrigé détaillé ({fiche.qcm.length})</h3>
          <div className="space-y-3">
            {fiche.qcm.map((q, i) => (
              <div key={q.id} className="print-avoid-break rounded-lg border border-slate-300 p-3 text-sm">
                <p className="font-semibold">
                  Question {i + 1} : <InlineMarkdown content={q.question} />
                </p>
                <ul className="mt-1.5 list-disc pl-5">
                  {q.options.map((opt, idx) => (
                    <li key={idx} className={idx === q.reponse_index ? 'font-bold' : ''}>
                      {String.fromCharCode(65 + idx)}. <InlineMarkdown content={opt} />
                      {idx === q.reponse_index ? ' ✓' : ''}
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-xs text-slate-700">
                  <strong>Explication :</strong> <InlineMarkdown content={q.explication} />
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
