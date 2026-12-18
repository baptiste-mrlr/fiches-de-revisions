export interface ProjetMeta {
  nom: string;
  formation: string;
  etablissement: string;
  versionSchema: number;
}

export interface UE {
  id: string;
  nom: string;
  description: string;
  ordre: number;
}

export interface Matiere {
  numero: number;
  slug: string;
  nom: string;
  nomCourt: string;
  ueId: string;
  icone: string;
  couleur: string;
  accentHex: string;
  gabarit: string;
  dossierCours?: string;
  dossierSources: string;
  dossierFiches: string;
  description: string;
  attentesPartiel: string[];
}

export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

export interface Flashcard {
  id: string;
  recto: string;
  verso: string;
  tag: string;
}

export interface QcmQuestion {
  id: string;
  question: string;
  options: string[];
  reponse_index: number;
  explication: string;
}

export type ResourceKind = 'moodle' | 'drive' | 'video' | 'article' | 'annale' | 'autre';

export interface FicheResource {
  id: string;
  titre: string;
  url: string;
  type: ResourceKind;
  description?: string;
}

export interface Fiche {
  id: string;
  slug: string;
  sourcePath: string;
  titre: string;
  matiere: string;
  chapitre: string;
  date_maj: string;
  duree_lecture: number;
  mots_cles: string[];
  statut: 'publie' | 'brouillon';
  auteurs: string[];
  headings: HeadingItem[];
  flashcards: Flashcard[];
  qcm: QcmQuestion[];
  ressources?: FicheResource[];
  body: string;
  searchText: string;
  updatedAt?: string;
  isCustom?: boolean;
  isOverridden?: boolean;
}

export interface FicheOverrideDoc extends Omit<Fiche, 'isOverridden'> {
  deleted?: boolean;
  isCustom?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export type HighlightColor = 'yellow' | 'emerald' | 'rose' | 'indigo';

export interface PersonalHighlight {
  id: string;
  text: string;
  color: HighlightColor;
  comment?: string;
  createdAt: string;
}

export interface PersonalFicheNote {
  ficheId: string;
  content: string;
  highlights: PersonalHighlight[];
  updatedAt: string;
}

export interface ContentIndex {
  generatedAt: string;
  projet: ProjetMeta;
  ues: UE[];
  matieres: Matiere[];
  fiches: Fiche[];
}

export type FicheStatutRevision = 'a_voir' | 'en_cours' | 'maitrisee';
export type FlashcardStatut = 'a_revoir' | 'maitrise';

export interface QcmBestScore {
  bestScore: number;
  total: number;
  updatedAt: string;
}

export type AvatarColor =
  | 'indigo'
  | 'violet'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'teal'
  | 'orange';

export type ParcoursL3 = 'formation_initiale' | 'alternance' | 'formation_continue';

export interface UserProfileInfo {
  firstName?: string;
  lastName?: string;
  avatarColor?: AvatarColor;
  avatarEmoji?: string;
  photoDataUrl?: string;
  parcours?: ParcoursL3;
  tdGroup?: string;
  entreprise?: string;
  targetGrade?: number;
  examDate?: string;
  bio?: string;
}

export type ThemePreference = 'system' | 'light' | 'dark' | 'sepia';
export type ReadingFontPreference = 'sans' | 'serif';
export type TextScalePreference = 'sm' | 'md' | 'lg';
export type AccentColorPreference = 'indigo' | 'violet' | 'emerald' | 'amber' | 'rose' | 'sky';

export interface UserPreferences {
  theme?: ThemePreference;
  fontFamily?: ReadingFontPreference;
  textScale?: TextScalePreference;
  accentColor?: AccentColorPreference;
  dailyGoal?: number;
}

export interface UserFavorites {
  fiches: string[];
  flashcards: string[];
  qcm: string[];
}

export interface UserProgress {
  version: 1;
  ficheStatus: Record<string, FicheStatutRevision>;
  qcmScores: Record<string, QcmBestScore>;
  flashcardStatus: Record<string, FlashcardStatut>;
  profile?: UserProfileInfo;
  studyDates?: string[];
  favorites?: UserFavorites;
  preferences?: UserPreferences;
  examDatesByMatiere?: Record<string, string>;
  lastSeenNewsAt?: string;
  updatedAt: string;
}
