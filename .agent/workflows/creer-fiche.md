---
description: Workflow étape par étape pour transformer un ou plusieurs supports de cours bruts (dossiers d'origine dossierCours ou sources/<matiere>/) en fiche de révision structurée et validée dans ReviseL3-MDO.
---

# Workflow : Créer ou mettre à jour une fiche de révision (`/creer-fiche`)

Suis scrupuleusement ces 6 étapes dans l'ordre dès que l'étudiant demande une fiche de révision sur une matière ou un chapitre :

## Étape 1 — Identifier la matière et les fichiers sources (lecture seule sur place)
1. Lis `config/matieres.json` pour vérifier le `slug` exact de la matière concernée, son `gabarit`, son dossier principal `dossierCours` (ex. `../Semestre 1/<Matière>`) et son éventuel dossier d'appoint `dossierSources`.
2. Liste les fichiers présents dans `dossierCours` (et, le cas échéant, dans `dossierSources` ou le chemin précis indiqué par l'étudiant). **Ne déplace, ne renomme et ne modifie jamais les fichiers dans les dossiers de cours.**
3. S'il y a plusieurs chapitres ou fichiers et que l'étudiant n'a pas précisé lequel traiter, demande confirmation en une phrase avant de rédiger.

## Étape 2 — Extraire les sources textuelles et lire les images
1. Pour tous les documents `.pdf`, `.docx`, `.pptx`, `.html`, `.txt` ou `.md` du chapitre :
   Exécute depuis la racine du projet :
   ```bash
   python scripts/extract_sources.py "<chemin_du_fichier_ou_dossier>"
   ```
   (Cible uniquement le(s) fichier(s) du chapitre demandé lorsque le dossier contient plusieurs chapitres).
2. Pour toutes les **photos de notes manuscrites ou de tableau** (`.jpg`, `.jpeg`, `.png`, `.webp`) signalées par le script ou présentes dans le dossier :
   - Ouvre chaque image directement avec `read_file` pour l'analyser visuellement.
   - Transcris fidèlement le contenu manuscrit, les schémas, tableaux et formules.
   - Signale tout passage illisible ou ambigu par **`[À vérifier dans le cours]`**.

## Étape 3 — Préparer le plan pédagogique selon le gabarit de la matière
1. Applique les règles strictes de `.agent/rules/generation-fiches.md`.
2. Vérifie les attentes spécifiques du gabarit de la matière (`financement-investissement`, `droit-du-travail`, `rh-management-equipe`, `marketing-b2b-distribution`, `digitalisation-si`, `outils-creation-graphique`, `anglais-management-toeic`, `pratiques-professionnelles`).
3. Vérifie que toute notion ou précision extérieure aux supports bruts est explicitement balisée **`[Complément méthodologique]`**.

## Étape 4 — Rédiger la fiche Markdown complète
Crée le fichier `content/fiches/<matiere>/<slug-chapitre>.md` (noms en minuscules sans accents séparés par des tirets) contenant :
1. **Frontmatter YAML complet** : `id`, `titre`, `matiere`, `chapitre`, `date_maj`, `duree_lecture`, `mots_cles`, `statut: "publie"`.
2. **`flashcards`** : au moins **8 flashcards** `{ recto, verso, tag }` couvrant définitions, formules/règles, auteurs/arrêts et pièges.
3. **`qcm`** : au moins **6 questions** `{ question, options, reponse_index, explication }` calibrées **niveau partiel L3** (mini-cas chiffrés, cas pratiques ou TOEIC Part 5/6 selon la matière).
4. **`## L'essentiel en 5 points`** en tout début de corps.
5. **Plan hiérarchique (`##`, `###`, `####`)** avec tableaux Markdown, formules LaTeX (`$...$` / `$$...$$`), schémas `mermaid` si pertinent, et encarts typés `:::definition`, `:::auteur`, `:::formule`, `:::vigilance`, `:::exemple`.

## Étape 5 — Indexer et valider techniquement
1. Exécute le script de validation et d'indexation depuis la racine :
   ```bash
   node scripts/build_index.mjs
   ```
   Corrige immédiatement toute erreur signalée (YAML invalide, nombre insuffisant de flashcards/QCM, bloc `:::` non refermé, `matiere` inconnue, `id` dupliqué).
2. Vérifie que la compilation de l'application web réussit sans erreur :
   ```bash
   npm --prefix web run build
   ```
   *(Sous Windows PowerShell, utilise `npm.cmd --prefix web run build` si la politique d'exécution bloque `npm.ps1`.)*

## Étape 6 — Rapport de livraison à l'étudiant
Présente un bref résumé structuré :
- Lien cliquable vers la fiche créée (`content/fiches/<matiere>/<slug-chapitre>.md`).
- Liste des sources traitées.
- Liste éventuelle des passages marqués `[À vérifier dans le cours]` ou `[Complément méthodologique]`.
- Rappel de la commande d'aperçu local (`npm run dev` dans `web/`) ou du `git push` vers `main` pour publier sur GitHub Pages.
