# ReviseL3-MDO — Espace de révision L3 Management des Organisations (IAE de Valenciennes)

**ReviseL3-MDO** combine deux volets complémentaires :

1. **Un espace de travail agentique dans Antigravity** : vous déposez vos cours bruts (PDF, `.docx`, `.pptx`, exports Google Docs, texte ou photos de notes manuscrites / du tableau) dans le dossier d'une matière, puis l'agent génère automatiquement une fiche structurée, fidèle au cours et enrichie de formules, schémas, flashcards et QCM de niveau partiel.
2. **Une application web statique moderne (PC & Mobile)** hébergeable gratuitement sur **GitHub Pages**, avec lecture structurée, recherche instantanée (`Ctrl+K` / `Cmd+K`), formules mathématiques KaTeX, diagrammes Mermaid, flashcards interactives, QCM corrigés, suivi personnel `localStorage` (avec export/import JSON) et export PDF A4 optimisé pour l'impression.

---

## 1. Matières configurées (`config/matieres.json`)

| Bloc / UE | Slug | Matière |
| :--- | :--- | :--- |
| **Bloc Cœur de Management** | `rh-management-equipe` | 1. RH et management d'équipe |
| **Bloc Cœur de Management** | `marketing-b2b-distribution` | 2. Marketing B to B et distribution |
| **Bloc Cœur de Management** | `financement-investissement` | 3. Financement et investissement |
| **UE : Appréhender le monde des affaires** | `droit-du-travail` | 4. Droit du travail |
| **UE : Maîtriser les outils numériques et quantitatifs** | `outils-creation-graphique` | 5. Outils création graphique |
| **UE : Maîtriser les outils numériques et quantitatifs** | `digitalisation-si` | 6. Digitalisation et système d’information |
| **UE : S'exprimer et communiquer en Anglais** | `anglais-management-toeic` | 7. Management English for International Communication 3 (dont TOEIC) |
| **UE : Se positionner vis-à-vis d'un champ professionnel** | `pratiques-professionnelles` | 8. Développer des pratiques professionnelles |
| **UE : Se positionner vis-à-vis d'un champ professionnel** | `innovation-design-thinking` | 9. Management de l'innovation et Design Thinking |

---

## 2. Arborescence du projet

```text
/
├── .agent/
│   ├── rules/generation-fiches.md     # Règles strictes suivies par l'agent
│   ├── workflows/creer-fiche.md       # Workflow étape par étape
│   └── skills/creer-fiche/SKILL.md    # Raccourci /creer-fiche dans Antigravity
├── .github/workflows/deploy.yml       # Déploiement automatique GitHub Pages
├── config/matieres.json               # Catalogue des UE, matières et gabarits
├── sources/                           # Vos supports bruts (1 sous-dossier/matière)
├── content/fiches/                    # Fiches générées en Markdown (.md)
├── scripts/
│   ├── extract_sources.py             # Extraction .pdf, .docx, .pptx, .html, .txt
│   └── build_index.mjs                # Validation + compilation JSON pour le frontend
└── web/                               # Application Vite + React + TypeScript + Tailwind CSS
```

### Confidentialité des supports enseignants (`.gitignore`)

Par défaut, le fichier `.gitignore` **ignore tout le contenu de `sources/`** (sauf `sources/README.md` et les fichiers `.gitkeep`), tout en versionnant vos fiches personnelles dans `content/fiches/`.
Vous pouvez donc publier votre application de révision sur un dépôt GitHub public sans exposer les diaporamas ou polycopiés originaux de vos professeurs.

---

## 3. Générer une fiche à partir de vos dossiers de cours actuels

Vous n'avez **rien à déplacer** : vos cours restent dans vos dossiers d'origine (par défaut `../Semestre 1/<Nom de la matière>/`, configurés via `dossierCours` dans `config/matieres.json`, en lecture seule).

1. **Ouvrez ce dossier (`Fiches de révisions`) comme espace de travail actif (Workspace)** dans Antigravity afin que les règles `.agent/rules/generation-fiches.md` et la commande `/creer-fiche` soient chargées automatiquement.
2. **Demandez directement la génération** dans le chat Antigravity, par exemple :
   - *« Fais-moi une fiche sur le chapitre 2 de Marketing B2B »*
   - ou `/creer-fiche` en précisant la matière et le chapitre (ou en joignant des photos de notes/tableau).
3. L'agent lit vos fichiers sur place avec `scripts/extract_sources.py` (sans jamais modifier vos dossiers d'origine), analyse vos images par vision (avec marqueur `[À vérifier dans le cours]` si besoin), rédige la fiche dans `content/fiches/<matiere>/<slug>.md`, puis valide l'index (`node scripts/build_index.mjs`).
*(Le dossier `sources/<matiere>/` reste disponible comme dépôt d'appoint si vous souhaitez y placer un fichier ponctuel sans l'exposer sur GitHub grâce au `.gitignore`.)*

---

## 4. Lancer l'aperçu local (PC)

### Prérequis
- **Node.js 20+** (testé avec Node 22 / 26)
- **Python 3.10+** (pour l'extraction des PDF / Word / PowerPoint)

### Installation (une seule fois)
```bash
# 1. Dépendances Python d'extraction
python -m pip install -r scripts/requirements.txt

# 2. Dépendances de l'application web
cd web
npm install
```

### Démarrer le serveur local
```bash
cd web
npm run dev
```
*(Sous Windows PowerShell, si l'exécution de scripts `.ps1` est restreinte, utilisez `npm.cmd run dev`.)*

L'application compile automatiquement `content/fiches/` vers `web/src/generated/content-index.json` puis ouvre le serveur local Vite.

---

## 5. Activer GitHub Pages en 3 clics

Le workflow `.github/workflows/deploy.yml` est déjà prêt (avec routage `HashRouter` et `VITE_BASE_PATH` automatique pour éviter toute erreur 404).

1. Créez un dépôt sur GitHub et poussez ce projet sur la branche **`main`**.
2. Sur GitHub, ouvrez **`Settings` → `Pages`**.
3. Dans **Build and deployment → Source**, sélectionnez **`GitHub Actions`**.

À chaque `git push` sur `main` (par exemple après avoir ajouté de nouvelles fiches), le site se reconstruit et se met à jour automatiquement en quelques dizaines de secondes.

---

## 6. Comptes utilisateurs, base de données Cloud Firestore & Mode Admin

L'application est connectée au projet Firebase **`revisel3-mdo-iae`** (Authentication + Cloud Firestore) :

- **Comptes étudiants (Promo)** : chaque étudiant peut créer son compte par **e-mail/mot de passe** ou se connecter en 1 clic via **Google**. Sa progression (statut des fiches, flashcards maîtrisées, meilleurs scores QCM) ainsi que ses **notes personnelles et passages surlignés** (`users/{uid}` et `users/{uid}/notes/{ficheId}`) sont privés et synchronisés en temps réel entre PC et mobile.
- **Mode invité & export JSON** : le site reste consultable sans compte (sauvegarde locale `localStorage`, plus boutons **« Exporter JSON »** / **« Importer JSON »**). À la première connexion, la progression locale est fusionnée automatiquement avec le cloud.
- **Mode Édition Admin (visible par toute la promo)** : réservé au compte administrateur vérifié (`baptiste.marliere@outlook.fr` + adresses autorisées dans `config/admins`). Depuis le site, l'Admin peut créer ou modifier en direct les fiches Markdown, flashcards et QCM (`fiches_overrides/{ficheId}`) ; toute modification est immédiatement visible par l'ensemble des visiteurs.

---

## 7. Application mobile installable & mode hors-ligne (PWA)

Le site est configuré en **Progressive Web App (PWA)** avec pré-cache des fiches/assets via `sw.js` et persistance IndexedDB Firestore :

- **Sur iPhone / iPad (Safari)** : ouvrez le site, touchez **Partager** puis **« Sur l’écran d’accueil »**.
- **Sur Android (Chrome / Edge / Samsung)** : cliquez sur la bannière **« Installer »** ou sur le menu `⋮` → **« Installer l’application »**.
- **Sur PC / Mac (Chrome / Edge)** : cliquez sur le bouton **« Installer l’app »** dans l'en-tête ou l'icône d'installation dans la barre d'adresse.

Une fois installée, l'application s'ouvre en plein écran et reste consultable même sans connexion Internet (les modifications de progression/notes sont resynchronisées automatiquement dès que le réseau revient).
