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
  body: string;
  searchText: string;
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

export interface UserProgress {
  version: 1;
  ficheStatus: Record<string, FicheStatutRevision>;
  qcmScores: Record<string, QcmBestScore>;
  flashcardStatus: Record<string, FlashcardStatut>;
  updatedAt: string;
}
