---
id: "digitalisation-si-cours-2-journee-agile-methode-scrum"
titre: "Gestion de projet Agile et méthode Scrum : du besoin utilisateur à l'incrément produit"
matiere: "digitalisation-si"
chapitre: "Cours 2 — La journée Agile & le framework Scrum"
date_maj: "2026-12-07"
duree_lecture: 14
mots_cles:
  - "Agilité"
  - "Manifeste Agile"
  - "Scrum"
  - "Kanban"
  - "SAFe"
  - "Product Owner"
  - "Scrum Master"
  - "User Story"
  - "INVEST"
  - "MoSCoW"
  - "Poker Planning"
  - "Vélocité"
  - "Burndown Chart"
statut: "publie"
flashcards:
  - recto: "Quelle proportion de projets en entreprise échoue selon le cours, et quelles en sont les 4 causes principales ?"
    verso: "2 projets sur 3 échouent, principalement à cause de : 1) objectifs imprécis ; 2) timing inadapté ; 3) mauvaise communication (vision fragmentée entre client, chef de projet, ingénieur, développeur) ; 4) manque de gestion des risques."
    tag: "Constats"
  - recto: "Quelles sont les 4 valeurs fondamentales du Manifeste Agile (2001, 17 spécialistes) ?"
    verso: "1) Les individus et leurs interactions > les processus et les outils ; 2) Des produits opérationnels > une documentation exhaustive ; 3) La collaboration avec les clients > la négociation contractuelle ; 4) L'adaptation au changement > le suivi d'un plan."
    tag: "Auteur / Cadre"
  - recto: "Comment distingue-t-on la méthode en V (séquentielle) de la méthode Agile (itérative et incrémentale) ?"
    verso: "En cycle en V (Roue → Essieu → Carrosserie → Voiture), le produit est inutilisable jusqu'à la fin : adapté uniquement si le besoin est 100 % délimité au départ. En Agile (Skateboard → Trottinette → Vélo → Moto → Voiture), chaque itération livre un produit testable et porteur de valeur."
    tag: "Distinction clé"
  - recto: "Comment choisir entre Kanban, SAFe / Nexus et Scrum ?"
    verso: "Flux continu sans itération fixe → Kanban ; déploiement massif multi-équipes → SAFe / Nexus ; une équipe produit itérative et auto-organisée → Scrum."
    tag: "Méthode"
  - recto: "Quelle est l'anatomie exacte d'une User Story (US) et quel outil prépare son recueil ?"
    verso: "« En tant que [Qui ? / Utilisateur], je souhaite [Quoi ? / Objectif] afin de [Pourquoi ? / Bénéfice]. » Elle s'appuie en amont sur des fiches profil (Personas, 5 à 15 archétypes max) issues d'écoute active et de retours clients."
    tag: "Définition"
  - recto: "Que signifie l'acronyme INVEST pour qualifier une User Story ?"
    verso: "I = Independent (pas de dépendance bloquante) ; N = Negotiable (arbitrable) ; V = Valuable (valeur métier/utilisateur) ; E = Estimable (complexité évaluable) ; S = Small (tient dans un Sprint) ; T = Testable (critères d'acceptation vérifiables)."
    tag: "Méthode"
  - recto: "Que signifie la matrice de priorisation MoSCoW utilisée sur le Product Backlog ?"
    verso: "M = Must Have (vital, le produit ne marche pas sans) ; S = Should Have (important, fort impact mais contournement possible) ; C = Could Have (confort, s'il reste temps/budget) ; W = Won't Have (hors périmètre pour cette version)."
    tag: "Méthode"
  - recto: "Comment se répartissent les responsabilités entre les 3 rôles Scrum ?"
    verso: "Product Owner (PO) : gère et priorise le Backlog (le « Quoi »). Dev Team : équipe auto-organisée sans hiérarchie interne qui estime et réalise les US (le « Comment »). Scrum Master (SM) : garant de la méthode, facilite les rituels et lève les obstacles."
    tag: "Rôles"
  - recto: "Quelles sont les 5 valeurs fondamentales de Scrum ?"
    verso: "Focus (concentration sur le Sprint en cours), Ouverture (transparence sur le travail et les défis), Respect (confiance envers chaque membre), Courage (faire ce qui est juste face aux problèmes complexes) et Engagement (implication personnelle)."
    tag: "Scrum"
  - recto: "Pourquoi le Poker Planning évite-t-il le chiffrage en jours, et à quoi servent la vélocité et le Burndown Chart ?"
    verso: "Il estime collectivement la complexité relative (Fibonacci 0..144, puissances de 2, tailles S–XL) pour engager l'équipe. La vélocité (moyenne des points livrés/sprint) permet au PO de calibrer les Sprints suivants, et le Burndown Chart suit le reste à faire réel face à la courbe idéale."
    tag: "Formule / Pilotage"
qcm:
  - question: "Lors du lancement d'un nouveau logiciel interne aux objectifs encore flous et appelés à évoluer avec les retours des utilisateurs, pourquoi le cycle en V échoue-t-il fréquemment ?"
    options:
      - "Parce qu'il livre un produit opérationnel trop tôt dès la deuxième semaine."
      - "Parce qu'il fige le périmètre au départ et rend le produit inutilisable jusqu'à la toute fin, amplifiant la déconnexion avec le besoin réel."
      - "Parce qu'il impose des réunions quotidiennes de 15 minutes trop rigides."
      - "Parce qu'il interdit toute documentation technique."
    reponse_index: 1
    explication: "Comme l'illustre la métaphore « Roue → Essieu → Carrosserie → Voiture », le cycle en V n'est adapté que lorsque le besoin est 100 % délimité au départ. Face à l'incertitude, il fragmente la vision entre acteurs et ne livre rien d'exploitable avant la fin."
  - question: "Une entreprise industrielle souhaite organiser ses 12 équipes de développement synchronisées sur un même programme logiciel massif. Quel cadre agile correspond le mieux à ce besoin ?"
    options:
      - "Kanban seul pour une équipe support."
      - "SAFe ou Nexus, conçus pour le déploiement massif multi-équipes."
      - "Un cycle en V pur sans itération."
      - "Uniquement le Poker Planning sans Product Owner."
    reponse_index: 1
    explication: "Selon l'arbre de décision du cours : flux continu sans itération fixe → Kanban ; une seule équipe produit itérative → Scrum ; déploiement massif multi-équipes → SAFe / Nexus."
  - question: "Laquelle de ces formulations respecte strictement l'anatomie d'une User Story et le filtre INVEST ?"
    options:
      - "« Développer une base de données PostgreSQL avec indexation B-Tree. »"
      - "« En tant que client, je souhaite recevoir un e-mail de confirmation avec mon récapitulatif afin de suivre ma commande. »"
      - "« Refaire tout le site e-commerce d'ici 6 mois pour augmenter le chiffre d'affaires. »"
      - "« En tant que développeur, je veux utiliser React 19 parce que c'est moderne. »"
    reponse_index: 1
    explication: "Le besoin utilisateur n'est pas une solution technique (options A et D) ni un bloc énorme non estimable dans un Sprint (option C). L'option B suit exactement « En tant que [Qui], je souhaite [Quoi] afin de [Bénéfice] » tout en étant indépendante, estimable, petite et testable."
  - question: "Dans la matrice MoSCoW d'une application de prise de rendez-vous en ligne, le client demande un système de paiement sécurisé (indispensable au fonctionnement) et une fonction de partage de facture sur les réseaux sociaux (bonus optionnel). Comment les classer ?"
    options:
      - "Paiement = Could Have ; Partage réseaux = Must Have."
      - "Paiement = Must Have ; Partage réseaux = Could Have (ou Won't Have sur la V1)."
      - "Les deux en Must Have pour satisfaire tout le monde."
      - "Paiement = Won't Have ; Partage réseaux = Should Have."
    reponse_index: 1
    explication: "Must Have (M) correspond aux fonctions vitales sans lesquelles le produit ne fonctionne pas. Could Have (C) regroupe les « nice to have » ajoutés uniquement s'il reste du temps et du budget, tandis que Won't Have (W) sort du périmètre de la version."
  - question: "Lors d'un Sprint, le Directeur Commercial exige que les développeurs ajoutent en urgence une nouvelle fonctionnalité non prévue, en contournant le Product Backlog. Qui est responsable de la priorisation du Backlog (« le Quoi ») et qui protège la méthode Scrum ?"
    options:
      - "La Dev Team arbitre le budget ; le client anime le Daily."
      - "Le Product Owner gère et priorise le Backlog (« le Quoi ») ; le Scrum Master veille au respect de la méthode et protège l'équipe des perturbations."
      - "Le Scrum Master rédige seul toutes les User Stories et impose les tâches techniques."
      - "Tout le monde modifie le Sprint en cours librement chaque matin."
    reponse_index: 1
    explication: "En Scrum, le Product Owner est l'unique garant du Product Backlog et de sa valeur (« le Quoi »), la Dev Team décide comment réaliser les US (« le Comment »), et le Scrum Master fait respecter le cadre et protège le focus de l'équipe sur le Sprint en cours."
  - question: "Lors des 3 derniers Sprints, une équipe a validé respectivement $46$, $54$ et $50$ Story Points selon la suite de Fibonacci. Combien de points le Product Owner peut-il raisonnablement cibler lors du prochain Sprint Planning ?"
    options:
      - "$150$ points, soit la somme des trois derniers Sprints."
      - "$50$ points, correspondant à la vélocité moyenne de l'équipe sur les 3 derniers Sprints."
      - "$21$ points, car il ne faut jamais dépasser un chiffre de Fibonacci."
      - "Un nombre fixé en jours-hommes par le Scrum Master seul."
    reponse_index: 1
    explication: "La vélocité moyenne vaut $(46 + 54 + 50) / 3 = 50\\text{ points/sprint}$. Le Product Owner utilise cette vélocité historique pour calibrer la charge réaliste du Sprint suivant à environ $50$ points."
  - question: "Chaque matin, le Daily Scrum d'une équipe dure 45 minutes car deux développeurs débattent en détail de l'architecture d'une API. Quelle règle de Scrum n'est pas respectée ?"
    options:
      - "Le Daily doit être réservé au Product Owner et au client."
      - "Le Daily dure 15 minutes maximum autour des 3 questions (alertes, fait hier, fait aujourd'hui) ; les débats techniques détaillés doivent être traités hors Daily."
      - "Le Daily ne se tient qu'au milieu du Sprint."
      - "On doit toujours voter au Poker Planning pendant le Daily."
    reponse_index: 1
    explication: "Le Daily Scrum est un point de synchronisation de 15 min max : alertes/besoin d'aide, travail accompli hier, travail prévu aujourd'hui. Si un sujet nécessite une discussion technique approfondie, on prévoit un point dédié hors Daily."
  - question: "Quelle distinction fondamentale sépare la Sprint Review (Démo) de la Rétrospective en fin de Sprint ?"
    options:
      - "La Sprint Review porte sur l'incrément produit présenté aux parties prenantes (métier) pour recueillir du feedback ; la Rétrospective porte sur l'amélioration interne des méthodes et du fonctionnement de l'équipe."
      - "La Sprint Review sert uniquement à calculer les salaires ; la Rétrospective est une réunion commerciale."
      - "Il n'y a aucune différence : les deux termes désignent la même réunion."
      - "La Rétrospective a lieu au début du Sprint et la Review au milieu."
    reponse_index: 0
    explication: "En fin de Sprint, la **Sprint Review & Démo** (1h, avec le métier) inspecte le **produit** livré et adapte le Backlog, tandis que la **Rétrospective** permet à l'équipe d'inspecter et d'adapter **sa propre façon de travailler**."
---

## L'essentiel en 5 points

1. **Pourquoi l'Agilité ?** **2 projets sur 3 en entreprise échouent** (objectifs imprécis, timing, communication, gestion des risques). Là où le cycle en V fige le périmètre et livre tard, l'Agilité livre des incréments testables dès les premières itérations.
2. **Le Manifeste Agile (2001)** place l'humain, le produit fonctionnel, la collaboration client et l'adaptation au changement au-dessus des processus rigides, de la documentation excessive et du suivi aveugle d'un plan.
3. **Du besoin au Backlog** : le Product Owner part de **Personas** (5 à 15 profils), rédige des **User Stories** (`En tant que… je souhaite… afin de…`), les filtre par **INVEST** et les priorise avec **MoSCoW** (`Must`, `Should`, `Could`, `Won't`).
4. **L'écosystème Scrum** repose sur **3 rôles** (**Product Owner** = le *Quoi*, **Dev Team** = le *Comment*, **Scrum Master** = garant de la méthode), **5 valeurs** (Focus, Ouverture, Respect, Courage, Engagement) et un pilotage par **Poker Planning**, **vélocité** et **Burndown Chart**.
5. **Un Sprint (2 à 4 semaines)** s'articule autour de **5 rituels précis** : *Sprint Planning*, *Daily Scrum* (15 min), *Backlog Refinement*, *Sprint Review / Démo* et *Rétrospective*, dans une boucle continue d'amélioration (*Inspecter et Adapter*).

---

## 1. Pourquoi l'Agilité ? Du modèle séquentiel au Manifeste Agile

### A. Le constat d'échec et le triangle projet
En entreprise, **2 projets sur 3 échouent** pour quatre raisons récurrentes : objectifs imprécis, timing inadapté, mauvaise communication (effet « téléphone arabe » entre client, chef de projet, ingénieur, développeur et ventes — vision fragmentée) et manque de gestion des risques.

Face au triangle **Qualité – Délais – Coût**, l'Agilité recherche deux leviers :
- **La Réactivité** : vitesse de réponse au marché ;
- **L'Efficience** : élimination radicale du gaspillage.

> **Idée centrale du cours :** *L'Agilité adapte la structure face à un besoin incertain, là où l'approche classique fige le périmètre.*

:::auteur Le Manifeste Agile (1991 / 2001) — 17 spécialistes du logiciel
En 2001, 17 spécialistes redéfinissent le développement produit autour de **4 valeurs** (et 3 piliers : **Flexibilité, Transparence, Anticipation**) :
1. **Les individus et leurs interactions** $>$ les processus et les outils ;
2. **Des produits opérationnels** $>$ une documentation exhaustive ;
3. **La collaboration avec les clients** $>$ la négociation contractuelle ;
4. **L'adaptation au changement** $>$ le suivi d'un plan.
:::

### B. Cycle en V (séquentiel) vs Méthode Agile (itérative et incrémentale)

| Critère | Méthode en V / Séquentielle | Méthode Agile / Itérative & Incrémentale |
| :--- | :--- | :--- |
| **Métaphore du cours** | 1. Roue → 2. Essieu → 3. Carrosserie → 4. Voiture | 1. Skateboard → 2. Trottinette → 3. Vélo → 4. Moto → 5. Voiture |
| **Disponibilité de la valeur** | Produit inutilisable jusqu'à la toute fin | Produit testable et porteur de valeur à chaque étape |
| **Rapport au changement** | Périmètre figé au départ ; changements coûteux | Apprentissage continu et ajustement via le feedback |
| **Quand l'utiliser ?** | Uniquement si le besoin est **100 % délimité au départ** | Dès que le besoin est incertain ou évolutif |

### C. Choisir le bon cadre Agile

```mermaid
flowchart TD
    Q["Quel est le besoin d'Agilité ?"] --> A["Flux continu sans itération fixe ?"]
    Q --> B["Déploiement massif multi-équipes ?"]
    Q --> C["Une seule équipe produit itérative ?"]
    A --> KA["Kanban"]
    B --> SA["SAFe / Nexus"]
    C --> SC["Scrum (framework roi pour équipes auto-organisées)"]
```

---

## 2. Du besoin utilisateur au Product Backlog : les 4 étapes

### Étape 1 — L'Empathie (recueil du besoin) et les Personas
On modélise les utilisateurs via des **Fiches Profil (Personas)** : $5$ à $15$ archétypes maximum décrivant **âge/genre, profession, objectifs, habitudes de navigation et expertise du domaine**.

:::vigilance Ne pas confondre besoin et solution technique
**Le besoin n'est pas une solution technique.** Il s'obtient par écoute active, ateliers et analyse des retours clients, avec un objectif : *se mettre dans la tête de l'utilisateur*.
:::

### Étape 2 — L'anatomie d'une User Story (US)

:::definition Format canonique d'une User Story (US)
$$\text{En tant que } [\text{Qui ? / Utilisateur}], \quad \text{je souhaite } [\text{Quoi ? / Objectif}] \quad \text{afin de } [\text{Pourquoi ? / Bénéfice}].$$

**Exemples du cours :**
- *« En tant qu'**utilisateur**, je veux **réinitialiser mon mot de passe** afin d'**accéder à mon compte**. »*
- *« En tant qu'**administrateur**, je veux **un tableau de bord des statistiques** afin d'**évaluer l'efficacité du site**. »*
:::

### Étape 3 — Le filtre de qualité `INVEST`

| Lettre | Critère | Signification opérationnelle |
| :---: | :--- | :--- |
| **I** | **Independent** | Pas de dépendance bloquante avec d'autres User Stories |
| **N** | **Negotiable** | Arbitrable entre le client (PO) et l'équipe |
| **V** | **Valuable** | Apporte une vraie valeur métier ou utilisateur |
| **E** | **Estimable** | L'équipe doit être capable d'en évaluer la complexité |
| **S** | **Small** | Suffisamment petite pour tenir dans une itération (Sprint) |
| **T** | **Testable** | Possède des critères d'acceptation clairs et vérifiables |

### Étape 4 — Le tri impitoyable du Product Backlog : méthode `MoSCoW`

Le **Product Owner** priorise l'ensemble des User Stories dans le **Product Backlog** pour maximiser la création de valeur immédiate :

| Catégorie | Signification | Décision produit |
| :--- | :--- | :--- |
| **M — Must Have** | **Vital** | Le produit ne fonctionne pas sans cela (indispensable) |
| **S — Should Have** | **Important, fort impact** | Des solutions de contournement existent temporairement |
| **C — Could Have** | **Nice to have (confort)** | Réalisé uniquement s'il reste du temps et du budget |
| **W — Won't Have** | **Hors périmètre** | Exclu pour cette version (*savoir dire non*) |

---

## 3. L'écosystème Scrum : rôles, valeurs et pilotage de l'effort

### A. Les 3 rôles Scrum et les 5 valeurs

| Rôle Scrum | Mission principale | Périmètre de décision |
| :--- | :--- | :--- |
| **Product Owner (PO)** | Le visionnaire : lien entre le métier/client et l'équipe ; recueille le besoin, rédige et priorise le Backlog | **Le « Quoi »** (valeur et priorités) |
| **Scrum Master (SM)** | Le chef d'orchestre : garant de la méthode, accompagne l'équipe, lève les obstacles, facilite les rituels | **Le cadre** (sans autorité hiérarchique) |
| **Dev Team** | Les bâtisseurs : équipe auto-organisée sans hiérarchie interne ; estime la charge, réalise les US et livre le produit | **Le « Comment »** (technique et exécution) |

Les **5 valeurs fondamentales de Scrum** animent ces 3 rôles : **Focus** (concentration sur le Sprint en cours), **Ouverture** (transparence totale sur le travail et les difficultés), **Respect** (confiance dans les compétences de chacun), **Courage** (faire ce qui est juste face aux problèmes complexes) et **Engagement** (implication personnelle).

### B. Poker Planning, Vélocité et Burndown Chart

:::formule Estimation collective (Poker Planning) et Vélocité de l'équipe
En Scrum, **pas de chiffrage en jours-hommes** : l'équipe estime collectivement la complexité relative des User Stories lors du **Poker Planning** à l'aide d'échelles dédiées :
- **Tailles de vêtement** : `S, M, L, XL`
- **Puissances de 2** : `2, 4, 8, 16, 32`
- **Suite de Fibonacci** : `0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144`

La capacité prévisible de l'équipe (**Vélocité**) se mesure sur les $k$ derniers Sprints terminés :

$$V_{\text{moy}} = \frac{1}{k} \sum_{i=1}^{k} P_i$$

**Légende des variables :**
- $V_{\text{moy}}$ : vélocité moyenne de l'équipe (en **points de complexité / sprint**).
- $k$ : nombre de Sprints historiques observés (sans unité, ex. $k = 3$).
- $P_i$ : somme des points des User Stories intégralement terminées (« Done ») au Sprint $i$ (en points).

**Exemple chiffré résolu (issu du cours) :**
Lors des $3$ derniers Sprints, une équipe a terminé respectivement $45$, $55$ et $50$ points selon l'échelle de Fibonacci.
1. Somme des points réalisés : $45 + 55 + 50 = 150\text{ points}$.
2. Vélocité moyenne : $V_{\text{moy}} = \frac{150}{3} = \mathbf{50\text{ points/sprint}}$.
3. Décision du Product Owner : lors du prochain *Sprint Planning*, le PO calibre le périmètre du nouveau Sprint autour de **$50\text{ points}$** (en piochant les US prioritaires en haut du Backlog).
:::

Deux outils visuels complètent ce pilotage au quotidien :
- **Le tableau de suivi du Sprint (Kanban de Sprint)** : colonnes `À faire` → `En cours` → `À tester` → `Terminé`.
- **Le Burndown Chart** : graphique comparant jour après jour la droite d'**effort idéal** et la courbe réelle du **reste à faire (en points)** jusqu'à $0$ en fin de Sprint.

---

## 4. La machinerie du Sprint et ses 5 rituels

```mermaid
flowchart LR
    B["1. Besoin\n(Capturé via Persona)"] --> D["2. Découpage\n(User Stories + filtre INVEST)"]
    D --> BL["3. Product Backlog\n(Trié par le PO via MoSCoW)"]
    BL --> SP["4. Réalisation\n(Sprint de 2 à 4 semaines\nDev Team + Scrum Master)"]
    SP --> L["5. Livraison\n(Incrément partiel,\nopérationnel et testé)"]
    L -. "Boucle Inspecter et Adapter" .-> B
```

### Tableau complet des 5 rituels d'un Sprint

| Rituel | Quand & Durée | Acteurs | Objectifs & Gains | Difficultés / Pièges à éviter |
| :--- | :--- | :--- | :--- | :--- |
| **1. Sprint Planning** | Début de sprint · **1h à 2h** | Dev Team + PO + SM | Présenter les US embarquées (déjà affinées), fixer l'objectif du Sprint, organiser les tâches | Embarquer plus de points que la vélocité réelle |
| **2. Daily Scrum** | Tous les matins · **15 min max** | Dev Team + PO + SM | Répondre à 3 points : *1) Alerte / besoin d'aide ; 2) Fait hier ; 3) Fait aujourd'hui* ; débloquer vite | Dépasser 15 min, rentrer dans des débats techniques (prévoir un point **hors daily**) |
| **3. Backlog Refinement** | Milieu de sprint · **1h à 2h** | Dev Team + PO + SM | Présenter les US des Sprints suivants, vérifier les prérequis, réaliser le chiffrage (**Poker Planning**) | Garder l'attention > 1h, évaluer les impacts sur toute la chaîne, chiffrer juste |
| **4. Sprint Review & Démo** | Fin de sprint · **1h** | Dev Team + PO + SM + **Métier** | Montrer concrètement l'incrément réalisé, prendre du recul, recueillir le feedback métier | Cadrer le destinataire du message (équipe vs business), arriver non préparé |
| **5. Rétrospective** | Fin de sprint | Dev Team + PO + SM | Analyser les pratiques internes de l'équipe et décider d'actions d'amélioration continue | Confondre avec la Démo produit ; ne pas suivre les actions décidées |

---

## 5. Application TD : Rôle du Product Owner sur un projet web

:::exemple Cas d'usage TD (notes de cours) — Site web d'une entreprise de pose et vente de clôtures
**Énoncé du cours :**
Vous êtes en charge de la création d'un site web pour une entreprise spécialisée dans la **pose et la vente de clôtures** :
- **LOT 1 (échéance 3 mois)** : livrer un site web fonctionnel et *user-friendly* présentant l'entreprise, les services, les produits et les réalisations.
- **LOT 2 (évolutions)** : mobiliser votre expertise pour identifier d'autres fonctionnalités utiles et proposer leur priorisation.

**[Complément méthodologique] Trame structurée de résolution façon Product Owner :**

1. **Personas (Étape 1 — Empathie) :**
   - *Persona A (Particulier propriétaire)* : veut comparer les types de clôtures (occultation, esthétique, budget) et voir des réalisations avant de demander un devis.
   - *Persona B (Professionnel / Collectivité)* : cherche des clôtures rigides haute sécurité, la zone d'intervention et un contact rapide.

2. **Exemples de User Stories filtrées `INVEST` (Étapes 2 & 3) :**
   - *« En tant que particulier, je souhaite filtrer la galerie des réalisations par matériau (PVC, aluminium, bois) afin d'identifier le rendu adapté à mon jardin. »*
   - *« En tant que prospect, je souhaite remplir un formulaire de demande de devis avec la longueur estimée afin d'être rappelé sous 48h. »*

3. **Découpage et priorisation `MoSCoW` (Étape 4 — Lot 1 vs Lot 2) :**

| Priorité MoSCoW | Périmètre | Fonctionnalités proposées |
| :--- | :--- | :--- |
| **Must Have (M)** | **LOT 1 (MVP 3 mois)** | Pages Entreprise & Zone d'intervention, Catalogue Produits & Services (pose), Galerie Réalisations, Formulaire de contact/devis, Responsive mobile & mentions légales |
| **Should Have (S)** | **LOT 1 / début LOT 2** | Filtres par matériau/hauteur sur le catalogue, prise de rendez-vous en ligne pour visite technique |
| **Could Have (C)** | **LOT 2 (évolutions)** | Configurateur / simulateur de métrage et d'estimation budgétaire en ligne, avis clients vérifiés |
| **Won't Have (W)** | **Hors version actuelle** | Paiement e-commerce complet avec livraison transporteur pour les professionnels |
:::
