import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronsUpDown,
  Circle,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Globe,
  GraduationCap,
  HardDrive,
  Highlighter,
  Layers,
  Link2,
  ListTree,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Share2,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type {
  ContentIndex,
  Fiche,
  FicheStatutRevision,
  FlashcardStatut,
  HighlightColor,
  QcmBestScore,
  ResourceKind,
  UserFavorites,
  UserPreferences,
} from '../types';
import { useAuth } from '../lib/auth';
import { getMatiereColors } from '../lib/palette';
import { recordRecentFiche } from '../lib/recentFiche';
import { useFicheNotes } from '../lib/personalNotes';
import { splitMarkdownBySections } from '../lib/admonitions';
import { saveUiPreferencesLocal, useUiPreferences } from '../lib/theme';
import { InlineMarkdown, RichMarkdown } from '../components/RichMarkdown';
import { FlashcardsDeck } from '../components/FlashcardsDeck';
import { QuizRunner } from '../components/QuizRunner';
import { PersonalNotesPanel } from '../components/PersonalNotesPanel';
import { ShareQrModal } from '../components/ShareQrModal';
import { QuickGlossaryDrawer } from '../components/QuickGlossaryDrawer';
import { ReportFeedbackModal } from '../components/ReportFeedbackModal';
import { triggerCelebration } from '../components/CelebrationToast';
import type { EditorTab } from '../components/FicheEditorModal';

interface FichePageProps {
  index: ContentIndex;
  getFicheStatus: (ficheId: string) => FicheStatutRevision;
  setFicheStatus: (ficheId: string, status: FicheStatutRevision) => void;
  flashcardStatus: Record<string, FlashcardStatut>;
  setFlashcardStatus: (cardId: string, status: FlashcardStatut) => void;
  qcmScores: Record<string, QcmBestScore>;
  onRecordQcmScore: (ficheId: string, score: number, total: number, matiere?: string) => void;
  isAdmin: boolean;
  onEditFiche: (fiche: Fiche, initialTab?: EditorTab) => void;
  onOpenAuth: () => void;
  onRecordStudyActivity?: () => void;
  favoriteFicheIds?: string[];
  favoriteCardIds?: string[];
  favoriteQuestionIds?: string[];
  onToggleFavorite?: (kind: keyof UserFavorites, itemId: string) => void;
  targetGrade?: number;
  onUpdatePreferences?: (patch: Partial<UserPreferences>) => void;
}

type TabKey = 'cours' | 'flashcards' | 'qcm' | 'notes';
type TextScale = 'sm' | 'md' | 'lg';

const RESOURCE_META: Record<
  ResourceKind,
  { label: string; Icon: typeof Link2; cls: string }
> = {
  moodle: {
    label: 'Moodle / IAE',
    Icon: GraduationCap,
    cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  drive: {
    label: 'Drive / PDF',
    Icon: HardDrive,
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  video: {
    label: 'Vidéo',
    Icon: Video,
    cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
  annale: {
    label: 'Annale / Sujet',
    Icon: FileText,
    cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  article: {
    label: 'Article / Site',
    Icon: Globe,
    cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  autre: {
    label: 'Ressource',
    Icon: Link2,
    cls: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
};

export function FichePage({
  index,
  getFicheStatus,
  setFicheStatus,
  flashcardStatus,
  setFlashcardStatus,
  qcmScores,
  onRecordQcmScore,
  isAdmin,
  onEditFiche,
  onOpenAuth,
  onRecordStudyActivity,
  favoriteFicheIds = [],
  favoriteCardIds = [],
  favoriteQuestionIds = [],
  onToggleFavorite,
  targetGrade,
  onUpdatePreferences,
}: FichePageProps) {
  const { matiereSlug, ficheSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const uiPrefs = useUiPreferences();
  const matiere = index.matieres.find((m) => m.slug === matiereSlug);
  const fiche = index.fiches.find((f) => f.matiere === matiereSlug && f.slug === ficheSlug);
  const colors = getMatiereColors(matiere?.couleur ?? 'indigo');

  const [activeTab, setActiveTab] = useState<TabKey>('cours');
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const [readProgress, setReadProgress] = useState<number>(0);
  const textScale: TextScale = uiPrefs.textScale ?? 'md';
  const [zenMode, setZenMode] = useState(false);
  const [recitationMode, setRecitationMode] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [mobileTocSheetOpen, setMobileTocSheetOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [quickGlossaryOpen, setQuickGlossaryOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [swipeFeedback, setSwipeFeedback] = useState<string | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; ignore: boolean } | null>(null);
  const swipeTimerRef = useRef<number | null>(null);
  const [shareSectionId, setShareSectionId] = useState<string | null>(null);
  const [includeExtrasInPrint, setIncludeExtrasInPrint] = useState<boolean>(false);
  const [includeNotesInPrint, setIncludeNotesInPrint] = useState<boolean>(false);
  const [printCompact, setPrintCompact] = useState<boolean>(false);
  const [printHideExamples, setPrintHideExamples] = useState<boolean>(false);
  const [printMenuOpen, setPrintMenuOpen] = useState<boolean>(false);
  const [sidebarTab, setSidebarTab] = useState<'toc' | 'notes'>('toc');
  const [visitedSections, setVisitedSections] = useState<string[]>([]);
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);
  const [hlCommentDraft, setHlCommentDraft] = useState<string>('');
  const [selectedExcerpt, setSelectedExcerpt] = useState<string>('');
  const [highlightSavedFeedback, setHighlightSavedFeedback] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const printMenuRef = useRef<HTMLDivElement | null>(null);

  const visitedStorageKey = fiche ? `revisel3_visited_sections_v1_${fiche.id}` : '';

  useEffect(() => {
    if (!visitedStorageKey) {
      setVisitedSections([]);
      return;
    }
    try {
      const raw = localStorage.getItem(visitedStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setVisitedSections(Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : []);
    } catch {
      setVisitedSections([]);
    }
  }, [visitedStorageKey]);

  const markSectionVisited = (sectionId: string) => {
    if (!sectionId || !visitedStorageKey) return;
    setVisitedSections((prev) => {
      if (prev.includes(sectionId)) return prev;
      const next = [...prev, sectionId];
      try {
        localStorage.setItem(visitedStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  };

  const toggleSectionVisited = (sectionId: string) => {
    if (!visitedStorageKey) return;
    setVisitedSections((prev) => {
      const next = prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId];
      try {
        localStorage.setItem(visitedStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  };

  const resetVisitedSections = () => {
    setVisitedSections([]);
    if (!visitedStorageKey) return;
    try {
      localStorage.removeItem(visitedStorageKey);
    } catch {
      // Ignore storage failures
    }
  };

  useEffect(() => {
    if (!printMenuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (printMenuRef.current && !printMenuRef.current.contains(e.target as Node)) {
        setPrintMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrintMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [printMenuOpen]);

  const triggerPrintWithOptions = () => {
    setPrintMenuOpen(false);
    document.body.classList.toggle('print-compact', printCompact);
    document.body.classList.toggle('print-hide-examples', printHideExamples);

    const cleanup = () => {
      document.body.classList.remove('print-compact', 'print-hide-examples');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 60);
  };

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleChangeTextScale = (nextScale: TextScale) => {
    saveUiPreferencesLocal({ ...uiPrefs, textScale: nextScale });
    onUpdatePreferences?.({ textScale: nextScale });
  };

  const articleRef = useRef<HTMLElement | null>(null);
  const mobileTocRef = useRef<HTMLDetailsElement | null>(null);
  const {
    note,
    savingState,
    updateNoteContent,
    addHighlight,
    updateHighlightComment,
    removeHighlight,
  } = useFicheNotes(fiche?.id ?? '', user);

  const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({
    cours: null,
    flashcards: null,
    qcm: null,
    notes: null,
  });
  const panelRefs = useRef<Record<TabKey, HTMLDivElement | null>>({
    cours: null,
    flashcards: null,
    qcm: null,
    notes: null,
  });

  const recordActivityRef = useRef(onRecordStudyActivity);
  recordActivityRef.current = onRecordStudyActivity;

  // Record last visited fiche + daily study activity + reset view state when changing fiche
  useEffect(() => {
    setActiveTab('cours');
    setZenMode(false);
    setRecitationMode(false);
    setCollapsedSections({});
    setMobileTocSheetOpen(false);
    setActiveHighlightId(null);
    setPrintMenuOpen(false);
    if (fiche) {
      recordRecentFiche(fiche);
      recordActivityRef.current?.();
      if (fiche.headings[0]) {
        setActiveHeadingId(fiche.headings[0].id);
      }
    }
  }, [fiche?.id]);

  // Deep-link ?section=<headingId> support (unfold target & scroll smoothly)
  const targetSectionParam = searchParams.get('section');
  useEffect(() => {
    if (!fiche || !targetSectionParam) return;
    setActiveTab('cours');
    setCollapsedSections((prev) => ({ ...prev, [targetSectionParam]: false }));
    const timer = window.setTimeout(() => {
      document.getElementById(targetSectionParam)?.scrollIntoView({ behavior: 'smooth' });
      setActiveHeadingId(targetSectionParam);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [fiche?.id, targetSectionParam]);

  // Escape exits Zen mode or mobile TOC sheet
  useEffect(() => {
    if (!zenMode && !mobileTocSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZenMode(false);
        setMobileTocSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zenMode, mobileTocSheetOpen]);

  // Scroll spy for interactive TOC + automatic chapter visited tracking
  useEffect(() => {
    if (!fiche || activeTab !== 'cours') return;
    const ids = fiche.headings.map((h) => h.id);
    if (ids.length === 0) return;
    const h2Set = new Set(fiche.headings.filter((h) => h.level === 2).map((h) => h.id));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveHeadingId(visible.target.id);
          if (h2Set.has(visible.target.id)) {
            markSectionVisited(visible.target.id);
          }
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

  // Reading progress bar calculation
  useEffect(() => {
    if (activeTab !== 'cours') {
      setReadProgress(0);
      return;
    }

    const updateProgress = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(el.offsetHeight - window.innerHeight * 0.55, 1);
      const passed = Math.max(0, -rect.top + 80);
      const pct = Math.min(100, Math.round((passed / totalScrollable) * 100));
      setReadProgress(pct);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [activeTab, fiche?.id]);

  // Sync hidden="until-found" find-in-page reveal with React activeTab
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    (['cours', 'flashcards', 'qcm', 'notes'] as TabKey[]).forEach((key) => {
      const panel = panelRefs.current[key];
      if (!panel) return;
      const onBeforeMatch = () => setActiveTab(key);
      panel.addEventListener('beforematch', onBeforeMatch);
      cleanups.push(() => panel.removeEventListener('beforematch', onBeforeMatch));
    });
    return () => cleanups.forEach((fn) => fn());
  }, [fiche?.id]);

  // Track text selection inside the fiche article to allow quick highlighting
  useEffect(() => {
    if (activeTab !== 'cours') {
      setSelectedExcerpt('');
      return;
    }
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !articleRef.current) return;
      const text = sel.toString().trim();
      if (text.length < 4) {
        setSelectedExcerpt('');
        return;
      }
      const anchor = sel.anchorNode;
      if (anchor && articleRef.current.contains(anchor)) {
        setSelectedExcerpt(text.slice(0, 1200));
      }
    };
    document.addEventListener('mouseup', handleSelectionChange);
    document.addEventListener('touchend', handleSelectionChange);
    return () => {
      document.removeEventListener('mouseup', handleSelectionChange);
      document.removeEventListener('touchend', handleSelectionChange);
    };
  }, [activeTab]);

  // Ensure selected tab scrolls cleanly into view when overflowing on narrow screens
  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTab]);

  const parsedBody = useMemo(
    () => (fiche ? splitMarkdownBySections(fiche.body) : { intro: '', sections: [] }),
    [fiche?.body],
  );

  const { prevFiche, nextFiche } = useMemo(() => {
    if (!fiche) return { prevFiche: null, nextFiche: null };
    const sameMatiere = index.fiches.filter((f) => f.matiere === fiche.matiere);
    const pool = sameMatiere.length > 1 ? sameMatiere : index.fiches;
    const pos = pool.findIndex((f) => f.id === fiche.id);
    if (pos === -1) return { prevFiche: null, nextFiche: null };
    return {
      prevFiche: pos > 0 ? pool[pos - 1] : null,
      nextFiche: pos < pool.length - 1 ? pool[pos + 1] : null,
    };
  }, [fiche, index.fiches]);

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
  const isFicheFavorite = favoriteFicheIds.includes(fiche.id);
  const notesCount = note.highlights.length + (note.content.trim() ? 1 : 0);
  const h2Headings = fiche.headings.filter((h) => h.level === 2);
  const visitedH2Count = h2Headings.filter((h) => visitedSections.includes(h.id)).length;
  const chaptersPct =
    h2Headings.length > 0 ? Math.round((visitedH2Count / h2Headings.length) * 100) : 0;
  const activeHighlight = activeHighlightId
    ? note.highlights.find((h) => h.id === activeHighlightId) ?? null
    : null;

  const handleOpenHighlight = (hlId: string) => {
    const found = note.highlights.find((h) => h.id === hlId);
    if (!found) return;
    setActiveHighlightId(hlId);
    setHlCommentDraft(found.comment ?? '');
  };
  const remainingMinutes = Math.max(
    1,
    Math.round(fiche.duree_lecture * (1 - readProgress / 100)),
  );
  const allSectionsCollapsed =
    parsedBody.sections.length > 0 &&
    parsedBody.sections.every((s) => Boolean(collapsedSections[s.id]));

  const toggleAllSections = () => {
    const nextState: Record<string, boolean> = {};
    const targetVal = !allSectionsCollapsed;
    for (const sec of parsedBody.sections) {
      nextState[sec.id] = targetVal;
    }
    setCollapsedSections(nextState);
  };

  const selectTab = (key: TabKey) => {
    setActiveTab(key);
    if (key !== 'cours') {
      setZenMode(false);
    }
  };

  const TAB_ORDER: TabKey[] = ['cours', 'flashcards', 'qcm', 'notes'];
  const TAB_LABELS: Record<TabKey, string> = {
    cours: 'Cours',
    flashcards: 'Flashcards',
    qcm: 'QCM',
    notes: 'Mes notes',
  };

  const handlePanelTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 1024 || e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const target = e.target as HTMLElement | null;
    const ignore = Boolean(
      target?.closest('table, .katex-display, .mermaid, .mermaid-container, pre, input, textarea, select, [data-no-swipe]'),
    );
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, ignore };
  };

  const handlePanelTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignore || e.changedTouches.length !== 1) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;

    const currentIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = dx < 0 ? currentIdx + 1 : currentIdx - 1;
    if (nextIdx < 0 || nextIdx >= TAB_ORDER.length) return;
    const nextTab = TAB_ORDER[nextIdx];
    selectTab(nextTab);
    setSwipeFeedback(dx < 0 ? `${TAB_LABELS[nextTab]} →` : `← ${TAB_LABELS[nextTab]}`);
    if (swipeTimerRef.current) window.clearTimeout(swipeTimerRef.current);
    swipeTimerRef.current = window.setTimeout(() => setSwipeFeedback(null), 900);
  };

  const tabSwipeProps = {
    onTouchStart: handlePanelTouchStart,
    onTouchEnd: handlePanelTouchEnd,
  };

  const handleSaveHighlight = (color: HighlightColor) => {
    if (!selectedExcerpt.trim()) return;
    addHighlight(selectedExcerpt, color);
    setSelectedExcerpt('');
    window.getSelection()?.removeAllRanges();
    setHighlightSavedFeedback(true);
    window.setTimeout(() => setHighlightSavedFeedback(false), 2200);
  };

  const jumpToHeading = (id: string) => {
    setActiveHeadingId(id);
    if (fiche.headings.some((h) => h.id === id && h.level === 2)) {
      markSectionVisited(id);
    }
    setMobileTocSheetOpen(false);
    setCollapsedSections((prev) => ({ ...prev, [id]: false }));
    if (mobileTocRef.current) {
      mobileTocRef.current.open = false;
    }
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 30);
  };

  const handleStatusChange = (nextStatus: FicheStatutRevision) => {
    setFicheStatus(fiche.id, nextStatus);
    if (nextStatus === 'maitrisee') {
      triggerCelebration({
        title: 'Fiche maîtrisée !',
        subtitle: `${fiche.titre} ajoutée à tes acquis.`,
      });
    }
  };

  return (
    <div
      className="space-y-5 sm:space-y-6"
      style={{ '--accent-tab': colors.hex } as CSSProperties}
    >
      {/* Barre de progression de lecture en haut de l'écran */}
      {activeTab === 'cours' ? (
        <div className="no-print pointer-events-none fixed inset-x-0 top-0 z-40 h-[3px] bg-transparent">
          <div
            className="h-full transition-[width] duration-150"
            style={{ width: `${readProgress}%`, backgroundColor: colors.hex }}
          />
        </div>
      ) : null}

      {/* En-tête réservé à l'impression A4 */}
      <div className="print-only-header">
        <span>
          <strong>Fiches de révisions L3 MDO</strong> · {matiere.nom} · {fiche.chapitre}
        </span>
        <span>{fiche.titre}</span>
      </div>

      {/* Fil d'Ariane + Barre d'actions (masqués en mode Zen) */}
      {!zenMode ? (
        <>
          <div className="no-print flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                to={`/matiere/${matiere.slug}`}
                className="inline-flex min-h-9 min-w-0 items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:opacity-80 dark:text-slate-400"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{matiere.nomCourt}</span>
              </Link>

              <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
                {onToggleFavorite ? (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite('fiches', fiche.id)}
                    aria-label={isFicheFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border text-xs font-semibold shadow-xs ${
                      isFicheFavorite
                        ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-800 dark:bg-amber-950/60'
                        : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${isFicheFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setQuickGlossaryOpen(true)}
                  aria-label="Ouvrir le glossaire rapide"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <BookMarked className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  aria-label="Signaler une erreur ou suggérer"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Flag className="h-4 w-4 text-amber-500" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShareSectionId(null);
                    setShareModalOpen(true);
                  }}
                  aria-label="Partager et QR Code"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                </button>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => onEditFiche(fiche, 'cours')}
                    className="inline-flex min-h-9 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white shadow-xs"
                    style={{ backgroundColor: colors.hex }}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Éditer
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  PDF
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onToggleFavorite ? (
                <button
                  type="button"
                  onClick={() => onToggleFavorite('fiches', fiche.id)}
                  className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-xs transition ${
                    isFicheFavorite
                      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isFicheFavorite ? 'fill-amber-500 text-amber-500' : ''}`} aria-hidden="true" />
                  {isFicheFavorite ? 'Favori' : 'Épingler'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setQuickGlossaryOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <BookMarked className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                Glossaire
              </button>
              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Flag className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                Signaler
              </button>
              <button
                type="button"
                onClick={() => {
                  setShareSectionId(null);
                  setShareModalOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <QrCode className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                Partager / QR
              </button>
              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => onEditFiche(fiche, 'cours')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
                  style={{ backgroundColor: colors.hex }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Modifier la fiche
                </button>
              ) : null}

              {/* Popover Options d'impression A4 */}
              <div ref={printMenuRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setPrintMenuOpen((o) => !o)}
                  aria-expanded={printMenuOpen}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Imprimer / PDF
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </button>

                {printMenuOpen ? (
                  <div
                    role="dialog"
                    aria-label="Options d'impression A4"
                    className="animate-fade-slide-up absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Options d’export PDF / A4
                    </p>

                    <div className="mt-3 space-y-2.5 text-xs">
                      <div>
                        <p className="mb-1.5 font-semibold text-slate-700 dark:text-slate-300">
                          Densité de mise en page
                        </p>
                        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                          <button
                            type="button"
                            onClick={() => setPrintCompact(false)}
                            className={`rounded-lg py-1 font-semibold transition ${
                              !printCompact
                                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Standard
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintCompact(true)}
                            className={`rounded-lg py-1 font-semibold transition ${
                              printCompact
                                ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Compact
                          </button>
                        </div>
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={printHideExamples}
                          onChange={(e) => setPrintHideExamples(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        Masquer les encarts Exemples
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={includeExtrasInPrint}
                          onChange={(e) => setIncludeExtrasInPrint(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        Inclure Flashcards &amp; QCM
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={includeNotesInPrint}
                          onChange={(e) => setIncludeNotesInPrint(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        Inclure mes notes personnelles
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={triggerPrintWithOptions}
                      className="mt-4 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Lancer l’impression / PDF
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* En-tête thématique de la fiche aux couleurs de la matière */}
          <header className={`overflow-hidden rounded-2xl border border-slate-200 p-5 shadow-xs sm:p-6 dark:border-slate-800 ${colors.heroGradient}`}>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="space-y-2">
                <p className={`text-xs font-bold tracking-wide uppercase ${colors.accentText}`}>
                  {matiere.nom} · {fiche.chapitre}
                </p>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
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
                      className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-slate-700"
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
                  onChange={(e) => handleStatusChange(e.target.value as FicheStatutRevision)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="a_voir">À voir</option>
                  <option value="en_cours">En cours de révision</option>
                  <option value="maitrisee">Maîtrisée ✓</option>
                </select>
              </div>
            </div>
          </header>

          {/* Barre d'onglets collante (Sticky) */}
          <div className="no-print sticky-fiche-tabs sticky top-14 z-20 -mx-3.5 border-b border-slate-200 bg-slate-50/95 px-3.5 backdrop-blur-md sm:top-15 sm:-mx-6 sm:px-6 dark:border-slate-800 dark:bg-slate-950/95">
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
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap text-slate-600 transition hover:text-slate-900 aria-selected:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100 dark:aria-selected:text-white"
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
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap text-slate-600 transition hover:text-slate-900 aria-selected:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100 dark:aria-selected:text-white"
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
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap text-slate-600 transition hover:text-slate-900 aria-selected:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100 dark:aria-selected:text-white"
              >
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
                QCM ({fiche.qcm.length})
              </button>

              <button
                ref={(el) => {
                  tabRefs.current.notes = el;
                }}
                type="button"
                role="tab"
                id="tab-notes"
                aria-selected={activeTab === 'notes'}
                {...(activeTab === 'notes' ? ({ focusgroupstart: '' } as Record<string, string>) : {})}
                onClick={() => selectTab('notes')}
                onFocus={() => selectTab('notes')}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap text-slate-600 transition hover:text-slate-900 aria-selected:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100 dark:aria-selected:text-white"
              >
                <NotebookPen className="h-4 w-4" aria-hidden="true" />
                Mes notes {notesCount > 0 ? `(${notesCount})` : ''}
              </button>
            </div>
          </div>
        </>
      ) : null}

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
        {...tabSwipeProps}
      >
        <div className={zenMode ? 'mx-auto max-w-3xl' : 'grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]'}>
          <div className="min-w-0 space-y-4">
            {/* Barre de confort de lecture : Taille texte, Récitation, Repliage, Mode Zen */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Taille :
                </span>
                {(
                  [
                    { key: 'sm', label: 'A-' },
                    { key: 'md', label: 'A' },
                    { key: 'lg', label: 'A+' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleChangeTextScale(opt.key)}
                    aria-pressed={textScale === opt.key}
                    className={`rounded-lg px-2 py-1 text-xs font-bold transition ${
                      textScale === opt.key
                        ? `${colors.softBg}`
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setRecitationMode((r) => !r)}
                  aria-pressed={recitationMode}
                  title="Floute temporairement les définitions et formules pour te tester en lisant"
                  className={`ml-1 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    recitationMode
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {recitationMode ? (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Récitation</span>
                </button>

                {parsedBody.sections.length > 0 ? (
                  <button
                    type="button"
                    onClick={toggleAllSections}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{allSectionsCollapsed ? 'Tout déplier' : 'Tout replier'}</span>
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {readProgress >= 95
                    ? '100 % · Lecture terminée ✓'
                    : `${readProgress} % · ~${remainingMinutes} min restantes`}
                </span>
                <button
                  type="button"
                  onClick={() => setZenMode((z) => !z)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    zenMode
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {zenMode ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Quitter Zen
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Mode Zen
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Sommaire repliable mobile */}
            {!zenMode && fiche.headings.length > 0 ? (
              <details
                ref={mobileTocRef}
                className="no-print rounded-xl border border-slate-200 bg-white p-3.5 lg:hidden dark:border-slate-800 dark:bg-slate-900"
              >
                <summary className="flex cursor-pointer items-center justify-between text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <span className="inline-flex items-center gap-2">
                    <ListTree className={`h-4 w-4 ${colors.accentText}`} aria-hidden="true" />
                    Sommaire de la fiche ({fiche.headings.length})
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </summary>
                <nav aria-label="Sommaire mobile" className="mt-3 max-h-72 space-y-1 overflow-y-auto border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  {fiche.headings.map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        jumpToHeading(h.id);
                      }}
                      className={`block rounded-lg py-1.5 text-xs transition ${
                        h.level === 2 ? 'font-semibold text-slate-800 dark:text-slate-200' : 'pl-3 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </details>
            ) : null}

            {selectedExcerpt ? (
              <div className="no-print sticky top-18 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-2.5 shadow-md backdrop-blur-xs dark:border-amber-800 dark:bg-amber-950/90">
                <div className="flex min-w-0 items-center gap-2 text-xs text-amber-950 dark:text-amber-100">
                  <Highlighter className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <span className="truncate font-medium">Surligner : « {selectedExcerpt} »</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {(
                    [
                      { color: 'yellow', label: 'Jaune', cls: 'bg-amber-400 text-amber-950 hover:bg-amber-300' },
                      { color: 'emerald', label: 'Vert', cls: 'bg-emerald-500 text-white hover:bg-emerald-400' },
                      { color: 'rose', label: 'Rose', cls: 'bg-rose-500 text-white hover:bg-rose-400' },
                      { color: 'indigo', label: 'Indigo', cls: 'bg-indigo-600 text-white hover:bg-indigo-500' },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.color}
                      type="button"
                      onClick={() => handleSaveHighlight(btn.color)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${btn.cls}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedExcerpt('')}
                    aria-label="Fermer"
                    className="rounded-lg p-1 text-slate-600 hover:bg-black/10 dark:text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}

            {highlightSavedFeedback ? (
              <div className="no-print rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                Passage surligné dans le cours et enregistré dans « Mes notes » !
              </div>
            ) : null}

            <article
              ref={articleRef}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900 print:border-0 print:p-0 print:shadow-none"
            >
              {parsedBody.sections.length === 0 ? (
                <RichMarkdown
                  markdown={fiche.body}
                  highlights={note.highlights}
                  textScale={textScale}
                  recitationMode={recitationMode}
                  onHighlightClick={handleOpenHighlight}
                />
              ) : (
                <div className="space-y-6">
                  {parsedBody.intro ? (
                    <RichMarkdown
                      markdown={parsedBody.intro}
                      highlights={note.highlights}
                      textScale={textScale}
                      recitationMode={recitationMode}
                      onHighlightClick={handleOpenHighlight}
                    />
                  ) : null}

                  {parsedBody.sections.map((sec) => {
                    const isCollapsed = Boolean(collapsedSections[sec.id]);
                    return (
                      <section key={sec.id} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800/80">
                        <div className="group flex items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                          <button
                            type="button"
                            id={sec.id}
                            aria-expanded={!isCollapsed}
                            onClick={() =>
                              setCollapsedSections((prev) => ({
                                ...prev,
                                [sec.id]: !prev[sec.id],
                              }))
                            }
                            className="scroll-mt-24 flex min-w-0 flex-1 items-center gap-2 text-left text-lg sm:text-xl font-bold tracking-tight text-slate-900 hover:text-indigo-700 dark:text-slate-50 dark:hover:text-indigo-300"
                          >
                            <ChevronDown
                              className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 no-print ${
                                isCollapsed ? '-rotate-90' : ''
                              }`}
                              aria-hidden="true"
                            />
                            <span className="min-w-0">{sec.title}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShareSectionId(sec.id);
                              setShareModalOpen(true);
                            }}
                            title="Partager un lien direct / QR Code vers ce chapitre"
                            aria-label={`Partager le chapitre ${sec.title}`}
                            className="no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 opacity-80 transition hover:bg-slate-100 hover:text-indigo-600 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-slate-800"
                          >
                            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className={isCollapsed ? 'hidden print-force-open pt-3' : 'pt-3'}>
                          <RichMarkdown
                            markdown={sec.markdown}
                            highlights={note.highlights}
                            textScale={textScale}
                            recitationMode={recitationMode}
                            onHighlightClick={handleOpenHighlight}
                          />
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Section Ressources & Liens utiles */}
            {(fiche.ressources && fiche.ressources.length > 0) || isAdmin ? (
              <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                    <Link2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    Ressources &amp; Liens utiles
                    {fiche.ressources && fiche.ressources.length > 0 ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {fiche.ressources.length}
                      </span>
                    ) : null}
                  </h2>
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onEditFiche(fiche, 'ressources')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Gérer les liens
                    </button>
                  ) : null}
                </div>

                {fiche.ressources && fiche.ressources.length > 0 ? (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {fiche.ressources.map((res) => {
                      const meta = RESOURCE_META[res.type] ?? RESOURCE_META.autre;
                      const ResIcon = meta.Icon;
                      return (
                        <a
                          key={res.id}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-700"
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.cls}`}>
                              <ResIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs sm:text-sm font-bold text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
                                {res.titre}
                              </p>
                              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {meta.label}
                                {res.description ? ` · ${res.description}` : ''}
                              </p>
                            </div>
                          </div>
                          <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-indigo-500" aria-hidden="true" />
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Aucun lien externe encore rattaché. Ajoute Moodle, Drive, vidéos ou annales depuis « Gérer les liens ».
                  </p>
                )}
              </section>
            ) : null}

            {/* Navigation Fiche précédente / Fiche suivante */}
            {!zenMode && (prevFiche || nextFiche) ? (
              <nav
                aria-label="Navigation entre fiches"
                className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {prevFiche ? (
                  <Link
                    to={`/matiere/${prevFiche.matiere}/${prevFiche.slug}`}
                    className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                  >
                    <ChevronLeft className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-indigo-500" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                        Fiche précédente
                      </p>
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {prevFiche.titre}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextFiche ? (
                  <Link
                    to={`/matiere/${nextFiche.matiere}/${nextFiche.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                        Fiche suivante
                      </p>
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {nextFiche.titre}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-indigo-500" aria-hidden="true" />
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </div>

          {/* Colonne latérale sticky sur PC : bascule Sommaire / Notes en marge */}
          {!zenMode ? (
            <aside className="no-print hidden lg:block">
              <div className="sticky top-32 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setSidebarTab('toc')}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                      sidebarTab === 'toc'
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <ListTree className="h-3.5 w-3.5" aria-hidden="true" />
                    Sommaire
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('notes')}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                      sidebarTab === 'notes'
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                    Notes {notesCount > 0 ? `(${notesCount})` : ''}
                  </button>
                </div>

                {sidebarTab === 'toc' ? (
                  <>
                    {h2Headings.length > 0 ? (
                      <div className="mb-3 space-y-1.5 rounded-xl bg-slate-50 px-2.5 py-2 dark:bg-slate-950/60">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            {visitedH2Count} / {h2Headings.length} chapitres parcourus
                          </span>
                          {visitedH2Count > 0 ? (
                            <button
                              type="button"
                              onClick={resetVisitedSections}
                              className="text-[10px] font-semibold text-slate-400 hover:text-indigo-600"
                            >
                              RAZ
                            </button>
                          ) : null}
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${chaptersPct}%` }}
                          />
                        </div>
                      </div>
                    ) : null}

                    {fiche.headings.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">
                        Aucun chapitre détecté.
                      </p>
                    ) : (
                      <nav aria-label="Sommaire de la fiche" className="max-h-[60vh] space-y-1 overflow-y-auto pr-1">
                        {fiche.headings.map((h) => {
                          const isActive = activeHeadingId === h.id;
                          const isH2 = h.level === 2;
                          const isVisited = isH2 && visitedSections.includes(h.id);
                          return (
                            <div key={h.id} className="flex items-start gap-1">
                              {isH2 ? (
                                <button
                                  type="button"
                                  onClick={() => toggleSectionVisited(h.id)}
                                  title={
                                    isVisited
                                      ? 'Marquer ce chapitre comme non parcouru'
                                      : 'Marquer ce chapitre comme parcouru'
                                  }
                                  aria-label={
                                    isVisited
                                      ? `Chapitre ${h.text} parcouru`
                                      : `Marquer ${h.text} comme parcouru`
                                  }
                                  className="mt-1.5 shrink-0 text-slate-300 hover:text-emerald-600 dark:text-slate-600"
                                >
                                  {isVisited ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                                  ) : (
                                    <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                </button>
                              ) : null}
                              <a
                                href={`#${h.id}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  jumpToHeading(h.id);
                                }}
                                className={`block min-w-0 flex-1 rounded-lg px-2 py-1.5 text-xs leading-snug transition ${
                                  h.level === 3 ? 'pl-5' : h.level === 4 ? 'pl-7' : 'font-medium'
                                } ${
                                  isActive
                                    ? `${colors.softBg} font-semibold`
                                    : isVisited
                                      ? 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60'
                                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                                }`}
                              >
                                {h.text}
                              </a>
                            </div>
                          );
                        })}
                      </nav>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      rows={8}
                      value={note.content}
                      onChange={(e) => updateNoteContent(e.target.value, false)}
                      placeholder="Prends des notes ici en lisant le cours…"
                      aria-label="Notes rapides en marge du cours"
                      className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        {savingState === 'saving'
                          ? 'Sauvegarde…'
                          : savingState === 'error'
                            ? 'Erreur'
                            : 'Enregistré'}
                      </span>
                      <button
                        type="button"
                        onClick={() => selectTab('notes')}
                        className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Vue complète →
                      </button>
                    </div>
                    {note.highlights.length > 0 ? (
                      <div className="max-h-40 space-y-1.5 overflow-y-auto border-t border-slate-100 pt-2 dark:border-slate-800">
                        <p className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                          Surlignages ({note.highlights.length})
                        </p>
                        {note.highlights.slice(0, 6).map((hl) => (
                          <button
                            key={hl.id}
                            type="button"
                            onClick={() => handleOpenHighlight(hl.id)}
                            className="block w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-left text-[11px] text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                          >
                            <span className="line-clamp-2">« {hl.text} »</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {/* Bouton flottant Retour en haut */}
      {showBackToTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Retour en haut de la page"
          title="Retour en haut"
          className="no-print fixed right-4 z-25 inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-lg backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-600 lg:right-6 lg:bottom-6 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200"
          style={{
            bottom:
              activeTab === 'cours' && fiche.headings.length > 0 && !zenMode
                ? 'calc(8rem + env(safe-area-inset-bottom))'
                : 'calc(4.6rem + env(safe-area-inset-bottom))',
          }}
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      {/* Bouton flottant mobile « Sommaire » au-dessus de MobileBottomNav (affiché dès que l'utilisateur défile) */}
      {activeTab === 'cours' && fiche.headings.length > 0 && !zenMode && showBackToTop ? (
        <button
          type="button"
          onClick={() => setMobileTocSheetOpen(true)}
          aria-label="Ouvrir le sommaire rapide"
          className="no-print fixed right-4 z-25 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:opacity-95 lg:hidden"
          style={{
            backgroundColor: colors.hex,
            bottom: 'calc(4.6rem + env(safe-area-inset-bottom))',
          }}
        >
          <ListTree className="h-4 w-4" aria-hidden="true" />
          Sommaire
        </button>
      ) : null}

      {/* Bottom-sheet tactile du Sommaire mobile */}
      {mobileTocSheetOpen ? (
        <div
          className="no-print fixed inset-0 z-[60] flex items-end bg-slate-950/60 lg:hidden backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Sommaire rapide de la fiche"
          onClick={() => setMobileTocSheetOpen(false)}
        >
          <div
            className="max-h-[75dvh] w-full overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ListTree className={`h-4 w-4 ${colors.accentText}`} aria-hidden="true" />
                <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Navigation dans la fiche
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileTocSheetOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  Haut
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTocSheetOpen(false)}
                  aria-label="Fermer"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <nav className="max-h-[58dvh] space-y-1 overflow-y-auto p-4">
              {h2Headings.length > 0 ? (
                <div className="mb-3 space-y-1 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/60">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <span>
                      {visitedH2Count} / {h2Headings.length} chapitres parcourus
                    </span>
                    <span>{chaptersPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${chaptersPct}%` }}
                    />
                  </div>
                </div>
              ) : null}
              {fiche.headings.map((h) => {
                const isActive = activeHeadingId === h.id;
                const isH2 = h.level === 2;
                const isVisited = isH2 && visitedSections.includes(h.id);
                return (
                  <div key={h.id} className="flex items-center gap-1.5">
                    {isH2 ? (
                      <button
                        type="button"
                        onClick={() => toggleSectionVisited(h.id)}
                        aria-label={isVisited ? 'Marquer non parcouru' : 'Marquer parcouru'}
                        className="shrink-0 p-1 text-slate-300 hover:text-emerald-600 dark:text-slate-600"
                      >
                        {isVisited ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                        ) : (
                          <Circle className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => jumpToHeading(h.id)}
                      className={`block min-w-0 flex-1 rounded-xl px-3 py-2 text-left text-xs transition ${
                        h.level === 3 ? 'pl-8' : h.level === 4 ? 'pl-11' : 'font-semibold'
                      } ${
                        isActive
                          ? `${colors.softBg} font-bold`
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {h.text}
                    </button>
                  </div>
                );
              })}
            </nav>
          </div>
        </div>
      ) : null}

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
        {...tabSwipeProps}
      >
        <div className="mx-auto max-w-3xl space-y-4">
          {isAdmin ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onEditFiche(fiche, 'flashcards')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${colors.softBg}`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Modifier / Ajouter des flashcards
              </button>
            </div>
          ) : null}
          <FlashcardsDeck
            cards={fiche.flashcards}
            flashcardStatus={flashcardStatus}
            onSetStatus={setFlashcardStatus}
            favoriteCardIds={favoriteCardIds}
            onToggleFavoriteCard={
              onToggleFavorite ? (cardId) => onToggleFavorite('flashcards', cardId) : undefined
            }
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
        {...tabSwipeProps}
      >
        <div className="mx-auto max-w-3xl space-y-4">
          {isAdmin ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onEditFiche(fiche, 'qcm')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${colors.softBg}`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Modifier / Ajouter des questions QCM
              </button>
            </div>
          ) : null}
          <QuizRunner
            ficheId={fiche.id}
            questions={fiche.qcm}
            bestScore={qcmScores[fiche.id]}
            onComplete={(score, total) => {
              onRecordQcmScore(fiche.id, score, total, fiche.matiere);
              const goal20 = targetGrade ?? 14;
              if (total > 0 && (score / total) * 20 >= goal20) {
                triggerCelebration({
                  title: `Bravo ! ${((score / total) * 20).toFixed(1)} / 20`,
                  subtitle: `Objectif atteint sur « ${fiche.titre} » !`,
                });
              }
            }}
            favoriteQuestionIds={favoriteQuestionIds}
            onToggleFavoriteQuestion={
              onToggleFavorite ? (qId) => onToggleFavorite('qcm', qId) : undefined
            }
          />
        </div>
      </div>

      {/* Panneau 4 : Notes personnelles & Surlignages */}
      <div
        ref={(el) => {
          panelRefs.current.notes = el;
        }}
        role="tabpanel"
        aria-labelledby="tab-notes"
        tabIndex={activeTab === 'notes' ? 0 : undefined}
        hidden={activeTab === 'notes' ? undefined : ('until-found' as unknown as boolean)}
        className="no-print"
        {...tabSwipeProps}
      >
        <div className="mx-auto max-w-4xl">
          <PersonalNotesPanel
            note={note}
            isSignedIn={Boolean(user)}
            savingState={savingState}
            onUpdateContent={updateNoteContent}
            onUpdateHighlightComment={updateHighlightComment}
            onRemoveHighlight={removeHighlight}
            onOpenAuth={onOpenAuth}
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

      {/* Section imprimable optionnelle : Notes personnelles & Surlignages */}
      {includeNotesInPrint && (note.content.trim() || note.highlights.length > 0) ? (
        <section className="print-only-revision mt-8 border-t-2 border-slate-300 pt-6">
          <h2 className="mb-4 text-lg font-bold">Mes notes personnelles &amp; passages clés</h2>

          {note.highlights.length > 0 ? (
            <div className="mb-4 space-y-2">
              <h3 className="text-base font-semibold">Passages surlignés ({note.highlights.length})</h3>
              {note.highlights.map((hl) => (
                <div key={hl.id} className="print-avoid-break rounded-lg border border-slate-300 p-3 text-sm">
                  <p>« {hl.text} »</p>
                  {hl.comment ? (
                    <p className="mt-1 text-xs text-slate-700">
                      <strong>Note :</strong> {hl.comment}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {note.content.trim() ? (
            <div className="print-avoid-break rounded-lg border border-slate-300 p-4 text-sm">
              <h3 className="mb-2 text-base font-semibold">Bloc-notes</h3>
              <RichMarkdown markdown={note.content} />
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="no-print mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => setReportModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:border-amber-300 hover:text-amber-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-amber-800 dark:hover:text-amber-300"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Signaler une erreur ou suggérer une amélioration sur cette fiche
        </button>
      </div>

      {swipeFeedback ? (
        <div
          aria-live="polite"
          className="no-print animate-fade-slide-up pointer-events-none fixed bottom-22 left-1/2 z-[62] -translate-x-1/2 rounded-full bg-slate-900/90 px-4 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-xs lg:hidden dark:bg-slate-100 dark:text-slate-900"
        >
          {swipeFeedback}
        </div>
      ) : null}

      <ShareQrModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        fiche={fiche}
        matiereNom={matiere.nom}
        initialSectionId={shareSectionId}
      />

      <QuickGlossaryDrawer
        open={quickGlossaryOpen}
        onClose={() => setQuickGlossaryOpen(false)}
        index={index}
        currentMatiereSlug={matiere.slug}
      />

      <ReportFeedbackModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        fiche={fiche}
        onOpenAuth={onOpenAuth}
      />

      {/* Bulle contextuelle au clic sur un passage surligné */}
      {activeHighlight ? (
        <div
          role="dialog"
          aria-label="Annotation du surlignage"
          className="no-print animate-fade-slide-up fixed bottom-20 left-1/2 z-[68] w-[calc(100vw-1.5rem)] max-w-md -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:bottom-6 dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <Highlighter className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              Passage surligné
            </span>
            <button
              type="button"
              onClick={() => setActiveHighlightId(null)}
              aria-label="Fermer"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1.5 line-clamp-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs italic text-slate-600 dark:bg-slate-950 dark:text-slate-300">
            « {activeHighlight.text} »
          </p>
          <textarea
            rows={2}
            value={hlCommentDraft}
            onChange={(e) => setHlCommentDraft(e.target.value)}
            placeholder="Ajouter ou modifier un commentaire…"
            className="mt-2.5 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                removeHighlight(activeHighlight.id);
                setActiveHighlightId(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Supprimer
            </button>
            <button
              type="button"
              onClick={() => {
                updateHighlightComment(activeHighlight.id, hlCommentDraft);
                setActiveHighlightId(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Enregistrer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
