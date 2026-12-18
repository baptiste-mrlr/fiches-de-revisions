import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  Flame,
  GraduationCap,
  Highlighter,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  NotebookPen,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Shield,
  Sparkles,
  Star,
  Target,
  Trash2,
  Upload,
  UserCheck,
  UserCog,
} from 'lucide-react';
import type {
  AvatarColor,
  BannerStyle,
  ContentIndex,
  Fiche,
  FicheStatutRevision,
  HighlightColor,
  ParcoursL3,
  PersonalFicheNote,
  UserFavorites,
  UserPreferences,
  UserProfileInfo,
  UserProgress,
} from '../types';
import { translateFirebaseAuthError, useAuth } from '../lib/auth';
import { computeStreakStats, type SyncState } from '../lib/storage';
import { useAllPersonalNotes } from '../lib/allPersonalNotes';
import { getMatiereColors, getMatiereIcon } from '../lib/palette';
import { ProgressRing } from '../components/ProgressRing';
import { ProfileAnalyticsCharts } from '../components/ProfileAnalyticsCharts';
import { ProfileFavoritesTab } from '../components/ProfileFavoritesTab';
import { ProfileBadgesAndPriorities } from '../components/ProfileBadgesAndPriorities';
import { AVATAR_THEMES, UserAvatar, getFullDisplayName } from '../components/UserAvatar';

interface ProfilePageProps {
  index: ContentIndex;
  progress: UserProgress;
  syncState: SyncState;
  getFicheStatus: (ficheId: string) => FicheStatutRevision;
  onUpdateProfile: (profile: UserProfileInfo) => void;
  onToggleFavorite?: (kind: keyof UserFavorites, itemId: string) => void;
  onUpdatePreferences?: (patch: Partial<UserPreferences>) => void;
  onSetMatiereExamDate?: (matiereSlug: string, isoDate: string | null) => void;
  onExportProgress: () => void;
  onImportProgress: (file: File) => Promise<{ ok: boolean; message: string }>;
  onResetProgress: () => void;
  onOpenAuth: () => void;
  onOpenNewFiche: () => void;
  onOpenAdminEmails: () => void;
}

type ProfileTab = 'stats' | 'favoris' | 'carnet' | 'identite' | 'securite';

const BANNER_OPTIONS: Array<{
  id: BannerStyle;
  label: string;
  heroCls: string;
  swatchCls: string;
}> = [
  {
    id: 'indigo',
    label: 'Indigo',
    heroCls: 'from-indigo-50/90 via-white to-violet-50/70 dark:from-indigo-950/40 dark:via-slate-900 dark:to-violet-950/25',
    swatchCls: 'bg-gradient-to-br from-indigo-500 to-violet-500',
  },
  {
    id: 'violet',
    label: 'Violet',
    heroCls: 'from-violet-50/90 via-white to-fuchsia-50/70 dark:from-violet-950/40 dark:via-slate-900 dark:to-fuchsia-950/25',
    swatchCls: 'bg-gradient-to-br from-violet-500 to-fuchsia-500',
  },
  {
    id: 'emerald',
    label: 'Émeraude',
    heroCls: 'from-emerald-50/90 via-white to-teal-50/70 dark:from-emerald-950/40 dark:via-slate-900 dark:to-teal-950/25',
    swatchCls: 'bg-gradient-to-br from-emerald-500 to-teal-500',
  },
  {
    id: 'sky',
    label: 'Azur',
    heroCls: 'from-sky-50/90 via-white to-cyan-50/70 dark:from-sky-950/40 dark:via-slate-900 dark:to-cyan-950/25',
    swatchCls: 'bg-gradient-to-br from-sky-500 to-cyan-500',
  },
  {
    id: 'amber',
    label: 'Ambre',
    heroCls: 'from-amber-50/90 via-white to-orange-50/70 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/25',
    swatchCls: 'bg-gradient-to-br from-amber-500 to-orange-500',
  },
  {
    id: 'rose',
    label: 'Framboise',
    heroCls: 'from-rose-50/90 via-white to-pink-50/70 dark:from-rose-950/40 dark:via-slate-900 dark:to-pink-950/25',
    swatchCls: 'bg-gradient-to-br from-rose-500 to-pink-500',
  },
  {
    id: 'slate',
    label: 'Ardoise',
    heroCls: 'from-slate-100/90 via-white to-slate-50/80 dark:from-slate-800/60 dark:via-slate-900 dark:to-slate-900',
    swatchCls: 'bg-gradient-to-br from-slate-500 to-slate-700',
  },
];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PARCOURS_LABELS: Record<ParcoursL3, string> = {
  formation_initiale: 'Formation initiale',
  alternance: 'Alternance',
  formation_continue: 'Formation continue',
};

const EMOJI_PRESETS = ['', '🎓', '📚', '🚀', '💡', '⚖️', '📊', '💼', '🏆'];

const HIGHLIGHT_COLOR_STYLES: Record<
  HighlightColor,
  { label: string; bgClass: string; borderClass: string; dotClass: string }
> = {
  yellow: {
    label: 'Essentiel',
    bgClass: 'bg-amber-50/90 dark:bg-amber-950/35',
    borderClass: 'border-amber-200 dark:border-amber-800/70',
    dotClass: 'bg-amber-400',
  },
  emerald: {
    label: 'Maîtrisé',
    bgClass: 'bg-emerald-50/90 dark:bg-emerald-950/35',
    borderClass: 'border-emerald-200 dark:border-emerald-800/70',
    dotClass: 'bg-emerald-500',
  },
  rose: {
    label: 'Piège / Attention',
    bgClass: 'bg-rose-50/90 dark:bg-rose-950/35',
    borderClass: 'border-rose-200 dark:border-rose-800/70',
    dotClass: 'bg-rose-500',
  },
  indigo: {
    label: 'Définition / Auteur',
    bgClass: 'bg-indigo-50/90 dark:bg-indigo-950/35',
    borderClass: 'border-indigo-200 dark:border-indigo-800/70',
    dotClass: 'bg-indigo-500',
  },
};

function computeExamCountdown(examDate?: string): number | null {
  if (!examDate || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return null;
  const [y, m, d] = examDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  return diffDays;
}

async function resizeAvatarImage(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Format d’image non pris en charge.'));
      el.src = objectUrl;
    });

    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Impossible de traiter cette image dans le navigateur.');

    const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = ((img.naturalWidth || img.width) - minSide) / 2;
    const sy = ((img.naturalHeight || img.height) - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > 135000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    }
    if (dataUrl.length > 145000) {
      throw new Error('L’image reste trop lourde après compression. Choisis une photo plus légère.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ProfilePage({
  index,
  progress,
  syncState,
  getFicheStatus,
  onUpdateProfile,
  onToggleFavorite,
  onUpdatePreferences,
  onSetMatiereExamDate,
  onExportProgress,
  onImportProgress,
  onResetProgress,
  onOpenAuth,
  onOpenNewFiche,
  onOpenAdminEmails,
}: ProfilePageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    isAdmin,
    isPrimaryAdmin,
    authProviders,
    updateAuthDisplayName,
    changePassword,
    resetPassword,
    deleteAccount,
    logout,
  } = useAuth();

  const initialTabParam = searchParams.get('tab');
  const resolvedInitialTab: ProfileTab =
    initialTabParam === 'favoris' ||
    initialTabParam === 'carnet' ||
    initialTabParam === 'identite' ||
    initialTabParam === 'securite'
      ? initialTabParam
      : 'stats';

  const [activeTab, setActiveTab] = useState<ProfileTab>(resolvedInitialTab);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (
      t === 'stats' ||
      t === 'favoris' ||
      t === 'carnet' ||
      t === 'identite' ||
      t === 'securite'
    ) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const switchTab = (tab: ProfileTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  // --- Centralized personal notes ---
  const {
    notesByFicheId,
    loading: notesLoading,
    totalWrittenNotes,
    totalHighlights,
    restoreNotesBatch,
    removeHighlightFromFiche,
  } = useAllPersonalNotes(index.fiches, user);

  const totalFavorites =
    (progress.favorites?.fiches?.length ?? 0) +
    (progress.favorites?.flashcards?.length ?? 0) +
    (progress.favorites?.qcm?.length ?? 0);

  // --- Global Statistics ---
  const stats = useMemo(() => {
    const totalFiches = index.fiches.length;
    let maitrisees = 0;
    let enCours = 0;
    let aVoir = 0;
    let totalFlashcards = 0;
    let flashcardsMaitrisees = 0;
    let flashcardsARevoir = 0;
    let qcmSum20 = 0;
    let qcmCount = 0;

    for (const fiche of index.fiches) {
      const st = getFicheStatus(fiche.id);
      if (st === 'maitrisee') maitrisees += 1;
      else if (st === 'en_cours') enCours += 1;
      else aVoir += 1;

      for (const card of fiche.flashcards) {
        totalFlashcards += 1;
        const cSt = progress.flashcardStatus[card.id];
        if (cSt === 'maitrise') flashcardsMaitrisees += 1;
        else if (cSt === 'a_revoir') flashcardsARevoir += 1;
      }

      const qcm = progress.qcmScores[fiche.id];
      if (qcm && qcm.total > 0) {
        qcmSum20 += (qcm.bestScore / qcm.total) * 20;
        qcmCount += 1;
      }
    }

    const globalPercent = totalFiches > 0 ? Math.round((maitrisees / totalFiches) * 100) : 0;
    const flashcardsPercent =
      totalFlashcards > 0 ? Math.round((flashcardsMaitrisees / totalFlashcards) * 100) : 0;
    const avgQcm20 = qcmCount > 0 ? Math.round((qcmSum20 / qcmCount) * 10) / 10 : null;

    return {
      totalFiches,
      maitrisees,
      enCours,
      aVoir,
      globalPercent,
      totalFlashcards,
      flashcardsMaitrisees,
      flashcardsARevoir,
      flashcardsPercent,
      avgQcm20,
      qcmCount,
    };
  }, [index.fiches, getFicheStatus, progress.flashcardStatus, progress.qcmScores]);

  const streakStats = useMemo(
    () => computeStreakStats(progress.studyDates),
    [progress.studyDates],
  );

  // --- Identity & Cursus Draft State ---
  const [firstName, setFirstName] = useState(progress.profile?.firstName ?? '');
  const [lastName, setLastName] = useState(progress.profile?.lastName ?? '');
  const [avatarColor, setAvatarColor] = useState<AvatarColor>(
    progress.profile?.avatarColor ?? 'indigo',
  );
  const [avatarEmoji, setAvatarEmoji] = useState(progress.profile?.avatarEmoji ?? '');
  const [bannerStyle, setBannerStyle] = useState<BannerStyle>(
    progress.profile?.bannerStyle ?? 'indigo',
  );
  const [photoDataUrl, setPhotoDataUrl] = useState(progress.profile?.photoDataUrl ?? '');
  const [parcours, setParcours] = useState<ParcoursL3 | ''>(progress.profile?.parcours ?? '');
  const [tdGroup, setTdGroup] = useState(progress.profile?.tdGroup ?? '');
  const [entreprise, setEntreprise] = useState(progress.profile?.entreprise ?? '');
  const [targetGradeInput, setTargetGradeInput] = useState(
    progress.profile?.targetGrade !== undefined ? String(progress.profile.targetGrade) : '',
  );
  const [examDate, setExamDate] = useState(progress.profile?.examDate ?? '');
  const [bio, setBio] = useState(progress.profile?.bio ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setFirstName(progress.profile?.firstName ?? '');
    setLastName(progress.profile?.lastName ?? '');
    setAvatarColor(progress.profile?.avatarColor ?? 'indigo');
    setAvatarEmoji(progress.profile?.avatarEmoji ?? '');
    setBannerStyle(progress.profile?.bannerStyle ?? 'indigo');
    setPhotoDataUrl(progress.profile?.photoDataUrl ?? '');
    setParcours(progress.profile?.parcours ?? '');
    setTdGroup(progress.profile?.tdGroup ?? '');
    setEntreprise(progress.profile?.entreprise ?? '');
    setTargetGradeInput(
      progress.profile?.targetGrade !== undefined ? String(progress.profile.targetGrade) : '',
    );
    setExamDate(progress.profile?.examDate ?? '');
    setBio(progress.profile?.bio ?? '');
  }, [progress.profile]);

  const draftProfilePreview: UserProfileInfo = {
    firstName: firstName.trim() || undefined,
    lastName: lastName.trim() || undefined,
    avatarColor,
    avatarEmoji: avatarEmoji || undefined,
    bannerStyle,
    photoDataUrl: photoDataUrl || undefined,
    parcours: parcours || undefined,
    tdGroup: tdGroup.trim() || undefined,
    entreprise: entreprise.trim() || undefined,
    bio: bio.trim() || undefined,
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileFeedback({ type: 'err', text: 'Sélectionne un fichier image (JPG, PNG, WebP).' });
      return;
    }
    try {
      const compressed = await resizeAvatarImage(file);
      setPhotoDataUrl(compressed);
      setAvatarEmoji('');
      setProfileFeedback({
        type: 'ok',
        text: 'Photo prête. Clique sur « Enregistrer mon profil » pour la sauvegarder.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'err',
        text: (err as Error).message || 'Impossible de charger cette photo.',
      });
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback(null);

    let parsedGrade: number | undefined;
    if (targetGradeInput.trim()) {
      const num = Number(targetGradeInput.replace(',', '.'));
      if (!Number.isFinite(num) || num < 0 || num > 20) {
        setProfileSaving(false);
        setProfileFeedback({
          type: 'err',
          text: 'L’objectif de moyenne doit être un nombre compris entre 0 et 20.',
        });
        return;
      }
      parsedGrade = Math.round(num * 10) / 10;
    }

    const nextProfile: UserProfileInfo = {
      firstName: firstName.trim() || undefined,
      lastName: lastName.trim() || undefined,
      avatarColor,
      avatarEmoji: avatarEmoji || undefined,
      bannerStyle,
      photoDataUrl: photoDataUrl || undefined,
      parcours: parcours || undefined,
      tdGroup: tdGroup.trim() || undefined,
      entreprise: entreprise.trim() || undefined,
      targetGrade: parsedGrade,
      examDate: examDate.trim() || undefined,
      bio: bio.trim() || undefined,
    };

    try {
      onUpdateProfile(nextProfile);
      const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
      if (user && fullName) {
        await updateAuthDisplayName(fullName);
      }
      setProfileFeedback({
        type: 'ok',
        text: user
          ? 'Profil enregistré et synchronisé sur ton compte.'
          : 'Profil enregistré localement sur cet appareil.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'err',
        text: translateFirebaseAuthError(err),
      });
    } finally {
      setProfileSaving(false);
    }
  };

  // --- Notebook ("Mon carnet") Filters ---
  const [carnetQuery, setCarnetQuery] = useState('');
  const [carnetMatiere, setCarnetMatiere] = useState<string>('all');
  const [carnetType, setCarnetType] = useState<'all' | 'notes' | 'highlights'>('all');
  const [carnetColor, setCarnetColor] = useState<HighlightColor | 'all'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const ficheById = useMemo(
    () => new Map<string, Fiche>(index.fiches.map((f) => [f.id, f])),
    [index.fiches],
  );
  const matiereBySlug = useMemo(
    () => new Map(index.matieres.map((m) => [m.slug, m])),
    [index.matieres],
  );

  const filteredCarnetEntries = useMemo(() => {
    const q = carnetQuery.trim().toLowerCase();
    const list: Array<{ note: PersonalFicheNote; fiche: Fiche | undefined }> = [];

    for (const note of Object.values(notesByFicheId)) {
      const fiche = ficheById.get(note.ficheId);
      if (carnetMatiere !== 'all' && fiche?.matiere !== carnetMatiere) continue;

      const hasContent = note.content.trim().length > 0;
      const matchingHighlights = note.highlights.filter((h) => {
        if (carnetColor !== 'all' && h.color !== carnetColor) return false;
        if (!q) return true;
        return (
          h.text.toLowerCase().includes(q) ||
          (h.comment && h.comment.toLowerCase().includes(q)) ||
          (fiche?.titre.toLowerCase().includes(q) ?? false)
        );
      });

      const contentMatchesQuery =
        hasContent &&
        (!q ||
          note.content.toLowerCase().includes(q) ||
          (fiche?.titre.toLowerCase().includes(q) ?? false));

      const includeNote =
        carnetType === 'highlights'
          ? matchingHighlights.length > 0
          : carnetType === 'notes'
            ? contentMatchesQuery && carnetColor === 'all'
            : (contentMatchesQuery && carnetColor === 'all') || matchingHighlights.length > 0;

      if (!includeNote) continue;

      list.push({
        fiche,
        note: {
          ...note,
          highlights: matchingHighlights,
        },
      });
    }

    list.sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt));
    return list;
  }, [notesByFicheId, ficheById, carnetQuery, carnetMatiere, carnetType, carnetColor]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  // --- Security & Data Management State ---
  const hasPasswordProvider = authProviders.includes('password');
  const hasGoogleProvider = authProviders.includes('google.com');

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [dataFeedback, setDataFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [deleteSectionOpen, setDeleteSectionOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    if (newPwd.length < 6) {
      setPwdFeedback({
        type: 'err',
        text: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
      });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdFeedback({ type: 'err', text: 'Les deux nouveaux mots de passe ne correspondent pas.' });
      return;
    }
    setPwdLoading(true);
    try {
      await changePassword(currentPwd, newPwd);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdFeedback({ type: 'ok', text: 'Mot de passe modifié avec succès.' });
    } catch (err) {
      setPwdFeedback({ type: 'err', text: translateFirebaseAuthError(err) });
    } finally {
      setPwdLoading(false);
    }
  };

  const handleSendPasswordSetup = async () => {
    if (!user?.email) return;
    setPwdLoading(true);
    setPwdFeedback(null);
    try {
      await resetPassword(user.email);
      setPwdFeedback({
        type: 'ok',
        text: `Un lien pour définir un mot de passe a été envoyé à ${user.email}.`,
      });
    } catch (err) {
      setPwdFeedback({ type: 'err', text: translateFirebaseAuthError(err) });
    } finally {
      setPwdLoading(false);
    }
  };

  const handleExportFullBackup = () => {
    if (Object.keys(notesByFicheId).length === 0) {
      onExportProgress();
      setDataFeedback({ type: 'ok', text: 'Sauvegarde JSON exportée avec succès.' });
      return;
    }
    const payload = {
      ...progress,
      notesByFicheId,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revisel3-mdo-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDataFeedback({
      type: 'ok',
      text: 'Sauvegarde complète exportée (progression, profil et carnet de notes).',
    });
  };

  const handleImportFullBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDataFeedback(null);

    const res = await onImportProgress(file);
    if (!res.ok) {
      setDataFeedback({ type: 'err', text: res.message });
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { notesByFicheId?: Record<string, PersonalFicheNote> };
      if (parsed.notesByFicheId && typeof parsed.notesByFicheId === 'object') {
        await restoreNotesBatch(parsed.notesByFicheId);
        setDataFeedback({
          type: 'ok',
          text: 'Progression, profil et carnet de notes importés avec succès.',
        });
        return;
      }
    } catch {
      // Notes batch optional
    }

    setDataFeedback({ type: 'ok', text: res.message });
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    if (deleteConfirmText.trim().toUpperCase() !== 'SUPPRIMER') {
      setDeleteError('Tape exactement SUPPRIMER pour confirmer la suppression définitive.');
      return;
    }
    setDeleteLoading(true);
    try {
      await deleteAccount(hasPasswordProvider ? deletePassword : undefined);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(translateFirebaseAuthError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const fullDisplayName = getFullDisplayName(progress.profile, user?.displayName, user?.email);
  const examCountdownDays = computeExamCountdown(progress.profile?.examDate);
  const targetGrade = progress.profile?.targetGrade;

  return (
    <div className="space-y-6 pb-8">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400">
            Tableau de bord
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">Mon Profil</span>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium dark:border-slate-800 dark:bg-slate-900">
          {user ? (
            syncState === 'synced' ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span className="text-emerald-700 dark:text-emerald-400">Cloud synchronisé (privé)</span>
              </>
            ) : syncState === 'error' ? (
              <>
                <CloudOff className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                <span className="text-rose-600 dark:text-rose-400">Erreur de synchronisation</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-500" aria-hidden="true" />
                <span>Synchronisation…</span>
              </>
            )
          ) : (
            <>
              <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>Profil local (appareil)</span>
            </>
          )}
        </div>
      </div>

      {/* Hero Header Card */}
      {(() => {
        const activeBanner =
          BANNER_OPTIONS.find(
            (b) =>
              b.id ===
              (activeTab === 'identite' ? bannerStyle : (progress.profile?.bannerStyle ?? 'indigo')),
          ) ?? BANNER_OPTIONS[0];
        const profileChecks = [
          Boolean(progress.profile?.firstName || progress.profile?.lastName),
          Boolean(progress.profile?.parcours),
          progress.profile?.targetGrade !== undefined,
          Boolean(progress.profile?.examDate),
          Boolean(progress.profile?.bio || progress.profile?.photoDataUrl),
        ];
        const completedCriteria = profileChecks.filter(Boolean).length;
        const completenessPct = Math.round((completedCriteria / profileChecks.length) * 100);
        return (
          <section
            className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br p-5 sm:p-7 shadow-xs dark:border-slate-800 ${activeBanner.heroCls}`}
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <UserAvatar
              profile={progress.profile}
              displayName={user?.displayName}
              email={user?.email}
              authPhotoUrl={user?.photoURL}
              size="xl"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                  {fullDisplayName}
                </h1>
                {isPrimaryAdmin ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    Admin principal
                  </span>
                ) : isAdmin ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    Admin
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <GraduationCap className="h-3 w-3" aria-hidden="true" />
                    L3 MDO · IAE Valenciennes
                  </span>
                )}
              </div>

              <p
                className={`text-xs sm:text-sm text-slate-600 dark:text-slate-400 ${
                  user?.email ? 'break-all' : 'break-words'
                }`}
              >
                {user?.email ?? 'Non connecté — tes données sont enregistrées uniquement sur ce navigateur.'}
              </p>

              {/* Academic & Goal Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {progress.profile?.parcours ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white/80 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-900/60 dark:bg-slate-900/80 dark:text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {PARCOURS_LABELS[progress.profile.parcours]}
                  </span>
                ) : null}

                {progress.profile?.tdGroup ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                    {progress.profile.tdGroup}
                  </span>
                ) : null}

                {progress.profile?.entreprise ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                    {progress.profile.entreprise}
                  </span>
                ) : null}

                {targetGrade !== undefined ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/90 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <Target className="h-3.5 w-3.5" aria-hidden="true" />
                    Objectif : {targetGrade}/20
                  </span>
                ) : null}

                {examCountdownDays !== null ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                      examCountdownDays <= 14 && examCountdownDays >= 0
                        ? 'border-amber-200 bg-amber-50/90 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'border-slate-200 bg-white/80 text-slate-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300'
                    }`}
                  >
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    {examCountdownDays === 0
                      ? 'Partiels aujourd’hui !'
                      : examCountdownDays > 0
                        ? `J-${examCountdownDays} avant les partiels`
                        : `Partiels passés (${Math.abs(examCountdownDays)} j)`}
                  </span>
                ) : null}
              </div>

              {progress.profile?.bio ? (
                <p className="pt-1 text-xs italic text-slate-600 dark:text-slate-300">
                  « {progress.profile.bio} »
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!user ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Se connecter / Synchroniser
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchTab('identite')}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700"
              >
                <UserCog className="h-4 w-4" aria-hidden="true" />
                Modifier mon profil
              </button>
            )}
          </div>
        </div>
            {completenessPct < 100 && activeTab !== 'identite' ? (
              <button
                type="button"
                onClick={() => switchTab('identite')}
                className="mt-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/75 px-3.5 py-2 text-left text-xs transition hover:border-indigo-300 dark:border-slate-700/70 dark:bg-slate-900/60"
              >
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Profil complété à {completenessPct}% ({completedCriteria}/{profileChecks.length}) — clique pour le personnaliser
                </span>
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${completenessPct}%` }}
                  />
                </div>
              </button>
            ) : null}
          </section>
        );
      })()}

      {/* Navigation Tabs (scrollable on mobile, inline bar on desktop) */}
      <div
        role="tablist"
        aria-label="Sections du profil utilisateur"
        className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5 sm:inline-flex dark:border-slate-800 dark:bg-slate-900/80"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stats'}
          onClick={() => switchTab('stats')}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'stats'
              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Statistiques</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'favoris'}
          onClick={() => switchTab('favoris')}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'favoris'
              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <Star className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
          <span>Mes Favoris ({totalFavorites})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'carnet'}
          onClick={() => switchTab('carnet')}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'carnet'
              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <NotebookPen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Mon carnet ({totalWrittenNotes + totalHighlights})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'identite'}
          onClick={() => switchTab('identite')}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'identite'
              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <UserCog className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Identité &amp; Cursus</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'securite'}
          onClick={() => switchTab('securite')}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'securite'
              ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-indigo-300'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Compte &amp; Sécurité</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1 : STATISTIQUES                                                */}
      {/* =================================================================== */}
      {activeTab === 'stats' ? (
        <div className="space-y-6">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Progression globale */}
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <ProgressRing percent={stats.globalPercent} size={74} strokeWidth={7} />
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Fiches L3 MDO
                </p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                  {stats.maitrisees} / {stats.totalFiches} maîtrisées
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {stats.enCours} en cours · {stats.aVoir} à voir
                </p>
              </div>
            </div>

            {/* Moyenne QCM */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Moyenne QCM
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Award className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2">
                <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                  {stats.avgQcm20 !== null ? `${stats.avgQcm20} / 20` : '— / 20'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {stats.qcmCount > 0
                    ? `Calculée sur ${stats.qcmCount} fiche${stats.qcmCount > 1 ? 's' : ''} évaluée${stats.qcmCount > 1 ? 's' : ''}`
                    : 'Complète un QCM pour obtenir ta moyenne'}
                  {targetGrade !== undefined && stats.avgQcm20 !== null
                    ? stats.avgQcm20 >= targetGrade
                      ? ` · Objectif (${targetGrade}/20) atteint !`
                      : ` · Objectif : ${targetGrade}/20`
                    : ''}
                </p>
              </div>
            </div>

            {/* Flashcards */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Flashcards
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2 space-y-2">
                <div className="flex items-baseline justify-between">
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                    {stats.flashcardsMaitrisees}
                    <span className="text-sm font-semibold text-slate-400">
                      {' '}
                      / {stats.totalFlashcards}
                    </span>
                  </p>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {stats.flashcardsPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${stats.flashcardsPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {stats.flashcardsARevoir} marquée{stats.flashcardsARevoir > 1 ? 's' : ''} « À revoir »
                </p>
              </div>
            </div>

            {/* Streak */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Série de révision
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-2 space-y-2">
                <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                  {streakStats.currentStreak} jour{streakStats.currentStreak > 1 ? 's' : ''}
                </p>
                <div
                  className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1"
                  title="Activité des 14 derniers jours"
                >
                  {streakStats.last14Days.map((d) => (
                    <div key={d.date} className="flex flex-col items-center gap-0.5">
                      <span
                        title={`${d.date}${d.active ? ' · Révisé' : ''}`}
                        className={`h-3.5 w-full rounded-[3px] ${
                          d.active
                            ? 'bg-amber-500 dark:bg-amber-400'
                            : d.isToday
                              ? 'border border-dashed border-slate-400 bg-slate-100 dark:border-slate-600 dark:bg-slate-800'
                              : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Record : {streakStats.longestStreak} j · {streakStats.totalStudyDays} j actif
                  {streakStats.totalStudyDays > 1 ? 's' : ''}
                </p>
              </div>
            </div>
          </div>

          <ProfileAnalyticsCharts index={index} progress={progress} />

          <ProfileBadgesAndPriorities
            index={index}
            progress={progress}
            getFicheStatus={getFicheStatus}
            totalWrittenNotes={totalWrittenNotes}
            totalHighlights={totalHighlights}
            streakStats={streakStats}
            onUpdatePreferences={onUpdatePreferences}
          />

          {/* Breakdown by UE & Subject */}
          <div className="space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Détail par UE et matière
            </h2>

            {[...index.ues]
              .sort((a, b) => a.ordre - b.ordre)
              .map((ue) => {
                const matieres = index.matieres
                  .filter((m) => m.ueId === ue.id)
                  .sort((a, b) => a.numero - b.numero);
                if (matieres.length === 0) return null;

                return (
                  <div
                    key={ue.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {ue.nom}
                    </h3>
                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      {matieres.map((mat) => {
                        const colors = getMatiereColors(mat.couleur);
                        const Icon = getMatiereIcon(mat.icone);
                        const matFiches = index.fiches.filter((f) => f.matiere === mat.slug);
                        const matMaitrisees = matFiches.filter(
                          (f) => getFicheStatus(f.id) === 'maitrisee',
                        ).length;
                        const matPercent =
                          matFiches.length > 0
                            ? Math.round((matMaitrisees / matFiches.length) * 100)
                            : 0;

                        let matCardsTotal = 0;
                        let matCardsDone = 0;
                        let best20Sum = 0;
                        let best20Count = 0;
                        for (const f of matFiches) {
                          for (const c of f.flashcards) {
                            matCardsTotal += 1;
                            if (progress.flashcardStatus[c.id] === 'maitrise') matCardsDone += 1;
                          }
                          const sc = progress.qcmScores[f.id];
                          if (sc && sc.total > 0) {
                            best20Sum += (sc.bestScore / sc.total) * 20;
                            best20Count += 1;
                          }
                        }
                        const matAvg20 =
                          best20Count > 0 ? Math.round((best20Sum / best20Count) * 10) / 10 : null;

                        return (
                          <Link
                            key={mat.slug}
                            to={`/matiere/${mat.slug}`}
                            className={`group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition ${colors.border} dark:border-slate-800 dark:bg-slate-950/60`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${colors.iconBg}`}
                                >
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                    {mat.nomCourt}
                                  </p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {matFiches.length} fiche{matFiches.length > 1 ? 's' : ''} ·{' '}
                                    {matMaitrisees} maîtrisée{matMaitrisees > 1 ? 's' : ''}
                                  </p>
                                </div>
                              </div>
                              <ArrowRight
                                className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-500"
                                aria-hidden="true"
                              />
                            </div>

                            <div className="mt-3 space-y-1.5">
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                                <div
                                  className={`h-full rounded-full ${colors.accentBar}`}
                                  style={{ width: `${matPercent}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                <span>
                                  Flashcards : {matCardsDone}/{matCardsTotal}
                                </span>
                                <span>
                                  {matAvg20 !== null ? `QCM : ${matAvg20}/20` : 'QCM : non passé'}
                                </span>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 2 : MES FAVORIS                                                 */}
      {/* =================================================================== */}
      {activeTab === 'favoris' ? (
        <ProfileFavoritesTab
          index={index}
          favorites={progress.favorites}
          onToggleFavorite={onToggleFavorite}
        />
      ) : null}

      {/* =================================================================== */}
      {/* TAB 3 : MON CARNET (NOTES & SURLIGNAGES CENTRALISÉS)                */}
      {/* =================================================================== */}
      {activeTab === 'carnet' ? (
        <div className="space-y-5">
          {/* Filter toolbar */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={carnetQuery}
                  onChange={(e) => setCarnetQuery(e.target.value)}
                  placeholder="Rechercher dans mes notes et passages surlignés…"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm sm:text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <select
                value={carnetMatiere}
                onChange={(e) => setCarnetMatiere(e.target.value)}
                aria-label="Filtrer par matière"
                className="h-11 appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-8 pl-3 text-sm sm:text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.65rem center',
                  backgroundSize: '1rem',
                }}
              >
                <option value="all">Toutes les matières</option>
                {index.matieres.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.nomCourt}
                  </option>
                ))}
              </select>

              {filteredCarnetEntries.length > 0 ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const lines: string[] = [
                        `# Mon carnet de révision — ReviseL3-MDO`,
                        ``,
                        `Exporté le ${new Date().toLocaleDateString('fr-FR')}`,
                        ``,
                      ];
                      for (const { note, fiche } of filteredCarnetEntries) {
                        const mat = fiche ? matiereBySlug.get(fiche.matiere) : undefined;
                        lines.push(`## ${mat ? `[${mat.nomCourt}] ` : ''}${fiche?.titre ?? note.ficheId}`);
                        lines.push('');
                        if (note.content.trim() && carnetColor === 'all' && carnetType !== 'highlights') {
                          lines.push('### Note personnelle');
                          lines.push(note.content.trim());
                          lines.push('');
                        }
                        if (note.highlights.length > 0 && carnetType !== 'notes') {
                          lines.push('### Passages surlignés');
                          for (const hl of note.highlights) {
                            const cfg = HIGHLIGHT_COLOR_STYLES[hl.color] ?? HIGHLIGHT_COLOR_STYLES.yellow;
                            lines.push(`> **${cfg.label}** : « ${hl.text} »`);
                            if (hl.comment) lines.push(`> _Note : ${hl.comment}_`);
                            lines.push('');
                          }
                        }
                      }
                      const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `mon-carnet-l3-mdo-${new Date().toISOString().slice(0, 10)}.md`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Download className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                    .md
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const sectionsHtml = filteredCarnetEntries
                        .map(({ note, fiche }) => {
                          const mat = fiche ? matiereBySlug.get(fiche.matiere) : undefined;
                          const noteBlock =
                            note.content.trim() && carnetColor === 'all' && carnetType !== 'highlights'
                              ? `<div class="block"><h3>Note personnelle</h3><p class="pre">${escapeHtml(note.content.trim())}</p></div>`
                              : '';
                          const hlBlock =
                            note.highlights.length > 0 && carnetType !== 'notes'
                              ? `<div class="block"><h3>Passages surlignés</h3>${note.highlights
                                  .map((hl) => {
                                    const cfg = HIGHLIGHT_COLOR_STYLES[hl.color] ?? HIGHLIGHT_COLOR_STYLES.yellow;
                                    return `<div class="hl"><strong>${escapeHtml(cfg.label)}</strong> : « ${escapeHtml(hl.text)} »${
                                      hl.comment ? `<div class="comment">Note : ${escapeHtml(hl.comment)}</div>` : ''
                                    }</div>`;
                                  })
                                  .join('')}</div>`
                              : '';
                          return `<article><h2>${mat ? `<span class="tag">${escapeHtml(mat.nomCourt)}</span> ` : ''}${escapeHtml(fiche?.titre ?? note.ficheId)}</h2>${noteBlock}${hlBlock}</article>`;
                        })
                        .join('');
                      const htmlDoc = `<!doctype html><html lang="fr"><head><meta charset="utf-8"/><title>Mon carnet L3 MDO</title><style>@page{size:A4;margin:14mm;}body{font-family:Arial,sans-serif;color:#0f172a;font-size:10pt;line-height:1.45;}h1{font-size:16pt;margin:0 0 4pt;}header{border-bottom:1.5px solid #cbd5e1;padding-bottom:8pt;margin-bottom:14pt;color:#475569;font-size:9pt;}article{margin-bottom:16pt;break-inside:avoid;}h2{font-size:12pt;margin:0 0 6pt;border-left:3px solid #4f46e5;padding-left:6pt;}h3{font-size:9.5pt;margin:6pt 0 3pt;color:#334155;}.tag{font-size:8pt;background:#eef2ff;color:#3730a3;padding:1pt 4pt;border-radius:3pt;}.pre{white-space:pre-wrap;margin:0;}.hl{border:1px solid #e2e8f0;border-left:3px solid #f59e0b;padding:6pt 8pt;margin:4pt 0;border-radius:4pt;break-inside:avoid;}.comment{font-size:8.5pt;font-style:italic;color:#475569;margin-top:3pt;}</style></head><body><header><h1>Mon carnet de révision — ReviseL3-MDO</h1>Exporté le ${new Date().toLocaleDateString('fr-FR')} · ${filteredCarnetEntries.length} fiche(s)</header>${sectionsHtml}</body></html>`;
                      const iframe = document.createElement('iframe');
                      iframe.style.position = 'fixed';
                      iframe.style.width = '0';
                      iframe.style.height = '0';
                      iframe.style.border = '0';
                      document.body.appendChild(iframe);
                      const doc = iframe.contentDocument || iframe.contentWindow?.document;
                      if (doc) {
                        doc.open();
                        doc.write(htmlDoc);
                        doc.close();
                        iframe.contentWindow?.focus();
                        window.setTimeout(() => {
                          iframe.contentWindow?.print();
                          window.setTimeout(() => iframe.remove(), 1000);
                        }, 200);
                      } else {
                        iframe.remove();
                      }
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Printer className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    PDF A4
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Tout' },
                    { id: 'notes', label: `Notes (${totalWrittenNotes})` },
                    { id: 'highlights', label: `Surlignages (${totalHighlights})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCarnetType(t.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      carnetType === t.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCarnetColor('all')}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                    carnetColor === 'all'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                  }`}
                >
                  Toutes couleurs
                </button>
                {(Object.keys(HIGHLIGHT_COLOR_STYLES) as HighlightColor[]).map((colorKey) => {
                  const cfg = HIGHLIGHT_COLOR_STYLES[colorKey];
                  return (
                    <button
                      key={colorKey}
                      type="button"
                      onClick={() => setCarnetColor(colorKey)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                        carnetColor === colorKey
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${cfg.dotClass}`} />
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {notesLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Chargement de ton carnet personnel…
            </div>
          ) : filteredCarnetEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <BookOpen className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">
                Aucune note ni passage surligné trouvé
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Sélectionne du texte pendant ta lecture d’une fiche pour le surligner en couleur, ou utilise l’onglet « Mes notes » d’une fiche : tout apparaîtra automatiquement ici.
              </p>
              <Link
                to="/"
                className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Parcourir mes fiches
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCarnetEntries.map(({ note, fiche }) => {
                const matiere = fiche ? matiereBySlug.get(fiche.matiere) : undefined;
                const matColors = getMatiereColors(matiere?.couleur ?? 'indigo');
                return (
                  <article
                    key={note.ficheId}
                    className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div className="min-w-0 space-y-1">
                        {matiere ? (
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${matColors.badge}`}
                          >
                            {matiere.nomCourt}
                          </span>
                        ) : null}
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                          {fiche?.titre ?? note.ficheId}
                        </h3>
                      </div>

                      {fiche ? (
                        <Link
                          to={`/matiere/${fiche.matiere}/${fiche.slug}`}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <span>Ouvrir la fiche</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>

                    {note.content.trim() && carnetColor === 'all' && carnetType !== 'highlights' ? (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                            <NotebookPen className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                            Note personnelle
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyText(`note-${note.ficheId}`, note.content)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-white hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            {copiedId === `note-${note.ficheId}` ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                                Copié
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                Copier
                              </>
                            )}
                          </button>
                        </div>
                        <p className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {note.content}
                        </p>
                      </div>
                    ) : null}

                    {note.highlights.length > 0 && carnetType !== 'notes' ? (
                      <div className="mt-3 space-y-2">
                        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                          <Highlighter className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                          Passages surlignés ({note.highlights.length})
                        </p>
                        <div className="space-y-2">
                          {note.highlights.map((hl) => {
                            const cfg = HIGHLIGHT_COLOR_STYLES[hl.color] ?? HIGHLIGHT_COLOR_STYLES.yellow;
                            return (
                              <div
                                key={hl.id}
                                className={`rounded-xl border p-3 text-xs sm:text-sm ${cfg.bgClass} ${cfg.borderClass}`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                    <span className={`h-2 w-2 rounded-full ${cfg.dotClass}`} />
                                    {cfg.label}
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => void copyText(hl.id, hl.text)}
                                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 hover:bg-white/70 dark:text-slate-400 dark:hover:bg-slate-900/60"
                                    >
                                      {copiedId === hl.id ? (
                                        <>
                                          <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                                          Copié
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-3 w-3" aria-hidden="true" />
                                          Copier
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!window.confirm('Supprimer ce passage surligné ?')) return;
                                        void removeHighlightFromFiche(note.ficheId, hl.id);
                                      }}
                                      aria-label="Supprimer ce surlignage"
                                      title="Supprimer"
                                      className="inline-flex items-center rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                                <p className="mt-1 leading-relaxed text-slate-800 dark:text-slate-100">
                                  « {hl.text} »
                                </p>
                                {hl.comment ? (
                                  <p className="mt-1.5 border-t border-slate-200/70 pt-1.5 text-xs italic text-slate-600 dark:border-slate-700/70 dark:text-slate-300">
                                    Note : {hl.comment}
                                  </p>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 3 : IDENTITÉ & CURSUS L3 MDO                                    */}
      {/* =================================================================== */}
      {activeTab === 'identite' ? (
        <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-6">
          {/* Avatar Customization */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Avatar et apparence
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Importe ta photo (redimensionnée automatiquement en local) ou choisis une couleur et une icône.
            </p>

            <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <UserAvatar
                  profile={draftProfilePreview}
                  displayName={user?.displayName}
                  email={user?.email}
                  authPhotoUrl={user?.photoURL}
                  size="xl"
                />
                <div className="flex flex-col gap-2">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePhotoUpload(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Camera className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                    Importer une photo
                  </button>
                  {photoDataUrl ? (
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl('')}
                      className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Retirer la photo
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="flex-1 space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Couleur du badge
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_THEMES.map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setAvatarColor(theme.id)}
                        title={theme.label}
                        aria-label={`Couleur ${theme.label}`}
                        className={`h-8 w-8 rounded-full transition ${theme.swatchClass} ${
                          avatarColor === theme.id
                            ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Initiales ou icône (affiché sans photo)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOJI_PRESETS.map((em) => (
                      <button
                        key={em || 'initials'}
                        type="button"
                        onClick={() => {
                          setAvatarEmoji(em);
                          if (em) setPhotoDataUrl('');
                        }}
                        className={`inline-flex min-h-9 items-center justify-center rounded-xl border px-3 text-xs font-semibold transition ${
                          avatarEmoji === em && !photoDataUrl
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {em || 'Initiales'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Bannière du profil
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {BANNER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBannerStyle(opt.id)}
                        title={opt.label}
                        aria-label={`Bannière ${opt.label}`}
                        className={`h-8 w-12 rounded-xl border transition ${opt.swatchCls} ${
                          bannerStyle === opt.id
                            ? 'border-slate-900 ring-2 ring-slate-900/30 dark:border-white dark:ring-white/30'
                            : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Identity & L3 MDO Academic Info */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Identité &amp; Cursus L3 MDO
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-firstname"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Prénom
                </label>
                <input
                  id="profile-firstname"
                  type="text"
                  maxLength={80}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex. Baptiste"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-lastname"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nom
                </label>
                <input
                  id="profile-lastname"
                  type="text"
                  maxLength={80}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ex. Marlière"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-parcours"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Parcours L3 MDO
                </label>
                <select
                  id="profile-parcours"
                  value={parcours}
                  onChange={(e) => setParcours(e.target.value as ParcoursL3 | '')}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="">Non précisé</option>
                  <option value="formation_initiale">Formation initiale</option>
                  <option value="alternance">Alternance (apprentissage / pro)</option>
                  <option value="formation_continue">Formation continue</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-tdgroup"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Groupe de TD
                </label>
                <input
                  id="profile-tdgroup"
                  type="text"
                  maxLength={40}
                  value={tdGroup}
                  onChange={(e) => setTdGroup(e.target.value)}
                  placeholder="Ex. TD 2"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-entreprise"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Entreprise / Lieu de stage ou alternance
                </label>
                <input
                  id="profile-entreprise"
                  type="text"
                  maxLength={120}
                  value={entreprise}
                  onChange={(e) => setEntreprise(e.target.value)}
                  placeholder="Optionnel"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-target"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Objectif de moyenne (/20)
                  </label>
                  <input
                    id="profile-target"
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={targetGradeInput}
                    onChange={(e) => setTargetGradeInput(e.target.value)}
                    placeholder="Ex. 14"
                    className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-examdate"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Prochains partiels
                  </label>
                  <input
                    id="profile-examdate"
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Objectif / mémo du semestre ({bio.length}/400)
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={400}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Ex. Objectif mention Bien pour entrer en Master Management à l’IAE…"
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            {profileFeedback ? (
              <div
                className={`mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  profileFeedback.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {profileFeedback.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{profileFeedback.text}</span>
              </div>
            ) : null}

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{profileSaving ? 'Enregistrement…' : 'Enregistrer mon profil'}</span>
              </button>
            </div>
          </section>

          {onSetMatiereExamDate ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-50">
                    <CalendarClock className="h-4.5 w-4.5 text-indigo-500" aria-hidden="true" />
                    Calendrier des partiels par matière
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Enregistré automatiquement : alimente tes comptes à rebours et tes priorités de révision.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {[...index.matieres]
                  .sort((a, b) => a.numero - b.numero)
                  .map((mat) => {
                    const colors = getMatiereColors(mat.couleur);
                    const val = progress.examDatesByMatiere?.[mat.slug] ?? '';
                    const cd = computeExamCountdown(val);
                    return (
                      <div
                        key={mat.slug}
                        className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${colors.badge}`}>
                            {mat.nomCourt}
                          </span>
                          {cd !== null ? (
                            <span
                              className={`text-[11px] font-bold ${
                                cd >= 0 && cd <= 14
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : cd < 0
                                    ? 'text-slate-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {cd === 0 ? "Aujourd'hui !" : cd > 0 ? `J-${cd}` : `Passé (${Math.abs(cd)} j)`}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Non définie</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="date"
                            value={val}
                            onChange={(e) => onSetMatiereExamDate(mat.slug, e.target.value || null)}
                            aria-label={`Date de partiel pour ${mat.nom}`}
                            className="min-h-9 flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                          {val ? (
                            <button
                              type="button"
                              onClick={() => onSetMatiereExamDate(mat.slug, null)}
                              aria-label={`Effacer la date de ${mat.nom}`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          ) : null}
        </form>
      ) : null}

      {/* =================================================================== */}
      {/* TAB 4 : COMPTE, SÉCURITÉ, DONNÉES & ZONE ADMIN                      */}
      {/* =================================================================== */}
      {activeTab === 'securite' ? (
        <div className="space-y-6">
          {/* Cloud & Sign-in Status */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Compte &amp; Confidentialité
            </h2>
            {user ? (
              <div className="mt-3 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Adresse e-mail :</span>{' '}
                  <span className="break-all">{user.email}</span>
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Méthodes actives :</span>{' '}
                  {hasGoogleProvider ? 'Google' : ''}
                  {hasGoogleProvider && hasPasswordProvider ? ' · ' : ''}
                  {hasPasswordProvider ? 'E-mail & mot de passe' : ''}
                  {!hasGoogleProvider && !hasPasswordProvider ? 'Firebase Auth' : ''}
                </p>
                <p className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                  <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Tes données, statistiques et notes sont 100 % privées et accessibles uniquement avec ton compte.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Tu utilises actuellement le mode hors-ligne local. Connecte-toi pour sauvegarder automatiquement ton profil, tes notes et ta progression sur PC et mobile.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Se connecter / Créer un compte
                </button>
              </div>
            )}
          </section>

          {/* Password Management (signed-in only) */}
          {user ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Mot de passe
                </h2>
              </div>

              {hasPasswordProvider ? (
                <form onSubmit={(e) => void handleChangePassword(e)} className="mt-4 space-y-3 max-w-md">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Mot de passe actuel
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Nouveau mot de passe (min. 6 caractères)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Confirmer le nouveau mot de passe
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      className="min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pwdLoading}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {pwdLoading ? 'Mise à jour…' : 'Mettre à jour le mot de passe'}
                  </button>
                </form>
              ) : (
                <div className="mt-3 space-y-3">
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    Ton compte utilise actuellement la connexion Google. Tu peux tout de même recevoir un lien par e-mail pour définir aussi un mot de passe classique.
                  </p>
                  <button
                    type="button"
                    disabled={pwdLoading}
                    onClick={() => void handleSendPasswordSetup()}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Définir un mot de passe par e-mail
                  </button>
                </div>
              )}

              {pwdFeedback ? (
                <p
                  className={`mt-3 text-xs font-medium ${
                    pwdFeedback.type === 'ok'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {pwdFeedback.text}
                </p>
              ) : null}
            </section>
          ) : null}

          {/* Data Backup & Reset */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Sauvegarde &amp; Gestion des données
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Exporte ou restaure tes statistiques, ton profil et l’ensemble de ton carnet de notes au format JSON.
            </p>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFullBackup(e)}
              className="hidden"
            />

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportFullBackup}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Download className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                Exporter toutes mes données (JSON)
              </button>

              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Upload className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                Importer une sauvegarde (JSON)
              </button>

              {!confirmResetOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2 text-xs sm:text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Réinitialiser ma progression
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2 dark:border-amber-800 dark:bg-amber-950/50">
                  <span className="px-1 text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Remettre fiches, QCM, flashcards et série à zéro ?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmResetOpen(false);
                      setDataFeedback({
                        type: 'ok',
                        text: 'Progression réinitialisée (ton identité et tes notes ont été conservées).',
                      });
                    }}
                    className="min-h-9 rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    Confirmer la remise à zéro
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(false)}
                    className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>

            {dataFeedback ? (
              <p
                className={`mt-3 text-xs font-medium ${
                  dataFeedback.type === 'ok'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {dataFeedback.text}
              </p>
            ) : null}
          </section>

          {/* Admin Zone */}
          {isAdmin || isPrimaryAdmin ? (
            <section className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/25">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Espace Administrateur
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Publie ou mets à jour des fiches en direct pour toute la promotion et gère les comptes habilités.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to="/admin"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Ouvrir le tableau de bord Admin
                </Link>
                <button
                  type="button"
                  onClick={onOpenNewFiche}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Créer une nouvelle fiche
                </button>
                {isPrimaryAdmin ? (
                  <button
                    type="button"
                    onClick={onOpenAdminEmails}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                  >
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    Gérer les accès Admin
                  </button>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Logout & RGPD Account Deletion */}
          {user ? (
            <section className="rounded-2xl border border-rose-200/80 bg-white p-5 dark:border-rose-900/50 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                Session &amp; Suppression du compte (RGPD)
              </h2>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Se déconnecter
                </button>

                {!deleteSectionOpen ? (
                  <button
                    type="button"
                    onClick={() => setDeleteSectionOpen(true)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Supprimer définitivement mon compte
                  </button>
                ) : null}
              </div>

              {deleteSectionOpen ? (
                <form
                  onSubmit={(e) => void handleDeleteAccount(e)}
                  className="mt-4 space-y-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/60 dark:bg-rose-950/30"
                >
                  <p className="text-xs leading-relaxed text-rose-800 dark:text-rose-200">
                    Cette action efface définitivement ton compte Firebase Auth, ta progression, ton profil et toutes tes notes personnelles dans le cloud ainsi que sur cet appareil.
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-rose-900 dark:text-rose-200">
                        Tape <code className="rounded bg-white/80 px-1 dark:bg-slate-900">SUPPRIMER</code>
                      </label>
                      <input
                        type="text"
                        required
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder="SUPPRIMER"
                        className="min-h-11 w-full min-w-0 rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-500 focus:outline-none dark:border-rose-800 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>

                    {hasPasswordProvider ? (
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-rose-900 dark:text-rose-200">
                          Mot de passe actuel
                        </label>
                        <input
                          type="password"
                          required
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          className="min-h-11 w-full min-w-0 rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-rose-500 focus:outline-none dark:border-rose-800 dark:bg-slate-950 dark:text-slate-100"
                        />
                      </div>
                    ) : null}
                  </div>

                  {deleteError ? (
                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      {deleteError}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={deleteLoading}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      {deleteLoading ? 'Suppression…' : 'Confirmer la suppression définitive'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteSectionOpen(false);
                        setDeleteError(null);
                      }}
                      className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
