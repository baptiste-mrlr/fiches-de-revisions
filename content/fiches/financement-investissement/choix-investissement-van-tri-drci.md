---
id: "financement-investissement-choix-investissement-van-tri-drci"
titre: "Choix d'investissement : Flux de trésorerie, VAN, TRI, IP et DRCI"
matiere: "financement-investissement"
chapitre: "Chapitre 1 — Décision d'investissement en avenir certain"
date_maj: "2026-12-01"
duree_lecture: 14
mots_cles:
  - "VAN"
  - "TRI"
  - "DRCI"
  - "Indice de profitabilité"
  - "CAF d'exploitation"
  - "BFRE"
  - "Actualisation"
statut: "publie"
flashcards:
  - recto: "Quelle est la formule générale de la Valeur Actuelle Nette ($VAN$) d'un projet ?"
    verso: "$VAN = -I_0 + \\sum_{t=1}^{n} FNT_t \\times (1 + k)^{-t}$ (avec $I_0$ la dépense initiale incluant $\\Delta BFRE_0$, $FNT_t$ le flux net de trésorerie de l'année $t$ et $k$ le taux d'actualisation)."
    tag: "Formule"
  - recto: "Comment calcule-t-on la CAF d'exploitation à partir de l'EBE et des DAP ?"
    verso: "$CAF_{\\text{expl}} = (EBE - DAP)(1 - \\tau_{IS}) + DAP$, soit de manière équivalente $EBE(1 - \\tau_{IS}) + DAP \\times \\tau_{IS}$ (économie d'impôt liée à l'amortissement)."
    tag: "Formule"
  - recto: "Pourquoi la variation du BFRE engagée au démarrage est-elle neutralisée en fin de projet ?"
    verso: "Le $BFRE$ correspond à un besoin de financement cyclique (stocks + créances clients $-$ dettes fournisseurs). Lorsque l'activité du projet s'arrête en année $n$, les stocks sont écoulés et les créances encaissées : la somme des $\\Delta BFRE$ est donc récupérée en $t=n$."
    tag: "Logique financière"
  - recto: "Quelle est la règle de décision du Taux de Rentabilité Interne ($TRI$) ?"
    verso: "Le $TRI$ est le taux d'actualisation $r^*$ qui annule la $VAN$ ($VAN(r^*) = 0$). Un projet isolé est rentable si $TRI > k$ (où $k$ est le coût du capital exigé par les apporteurs de fonds)."
    tag: "Critère"
  - recto: "Que mesure l'Indice de Profitabilité ($IP$) et quand est-il supérieur à $1$ ?"
    verso: "$IP = \\frac{\\sum_{t=1}^{n} FNT_t (1+k)^{-t}}{I_0} = 1 + \\frac{VAN}{I_0}$. Il mesure la valeur créée par euro investi. Il est strictement supérieur à $1$ dès que $VAN > 0$."
    tag: "Formule"
  - recto: "Quelle est la principale limite du $DRCI$ (Délai de Récupération du Capital Investi) ?"
    verso: "Le $DRCI$ est un critère de liquidité et de risque, pas de rentabilité : il ignore totalement les flux nets de trésorerie perçus après la date de récupération du capital investi."
    tag: "Piège"
  - recto: "En cas de conflit de classement entre $VAN$ et $TRI$ pour deux projets mutuellement exclusifs, lequel prime et pourquoi ?"
    verso: "La $VAN$ prime toujours en univers financier rationnel, car elle mesure la création de richesse absolue et suppose le réinvestissement des flux au coût du capital $k$ (hypothèse réaliste), alors que le $TRI$ suppose un réinvestissement au $TRI$ lui-même."
    tag: "Piège"
  - recto: "Comment arbitrer entre deux projets mutuellement exclusifs de durées de vie différentes ($n_A \\neq n_B$) ?"
    verso: "Il est interdit de comparer directement leurs $VAN$. On utilise soit la méthode du renouvellement à l'identique (PPCM des durées), soit l'Annuité Équivalente ($AE = \\frac{VAN \\times k}{1 - (1+k)^{-n}}$) en retenant l'$AE$ la plus élevée."
    tag: "Méthode"
  - recto: "Comment traite-t-on les frais financiers d'emprunt dans le calcul des $FNT$ d'un projet d'investissement ?"
    verso: "On les exclut des flux d'exploitation ! L'impact du financement (coût de la dette et économie d'IS sur intérêts) est déjà intégré dans le taux d'actualisation ($CMPC$)."
    tag: "Piège"
  - recto: "Quel auteur a formalisé le théorème de séparation et la règle de la valeur actuelle en choix d'investissement ?"
    verso: "Irving Fisher (1930, *The Theory of Interest*) : la décision d'investissement (maximiser la $VAN$ au taux du marché) est indépendante des préférences de consommation et du mode de financement."
    tag: "Auteur"
qcm:
  - question: "Une machine coûte $80\\,000\\text{ €}$ HT, amortie linéairement sur $4$ ans. Elle génère un $EBE$ annuel de $40\\,000\\text{ €}$. Avec un taux d'IS de $25\\,\\%$, quelle est la $CAF_{\\text{expl}}$ annuelle ?"
    options:
      - "$35\\,000\\text{ €}$"
      - "$30\\,000\\text{ €}$"
      - "$25\\,000\\text{ €}$"
      - "$15\\,000\\text{ €}$"
    reponse_index: 0
    explication: "DAP annuelle $= 80\\,000 / 4 = 20\\,000\\text{ €}$. Résultat d'exploitation $= 40\\,000 - 20\\,000 = 20\\,000\\text{ €}$. Après IS à $25\\,\\%$, Résultat net $= 20\\,000 \\times 0{,}75 = 15\\,000\\text{ €}$. Donc $CAF_{\\text{expl}} = 15\\,000 + 20\\,000 = 35\\,000\\text{ €}$ (ou $40\\,000 \\times 0{,}75 + 20\\,000 \\times 0{,}25 = 35\\,000\\text{ €}$)."
  - question: "Un projet nécessite un investissement matériel de $100\\,000\\text{ €}$ et un $\\Delta BFRE$ initial de $15\\,000\\text{ €}$. La somme des $FNT$ actualisés sur la durée du projet vaut $138\\,000\\text{ €}$. Quel est l'Indice de Profitabilité ($IP$) ?"
    options:
      - "$1{,}38$"
      - "$1{,}20$"
      - "$0{,}83$"
      - "$1{,}15$"
    reponse_index: 1
    explication: "La dépense initiale totale $I_0$ inclut l'équipement ET la variation initiale du BFRE : $I_0 = 100\\,000 + 15\\,000 = 115\\,000\\text{ €}$. Donc $IP = 138\\,000 / 115\\,000 = 1{,}20$. Oublier le $\\Delta BFRE$ donne à tort $1{,}38$."
  - question: "À la fin de la durée de vie ($t = 4$), un équipement totalement amorti ($VNC = 0\\text{ €}$) est revendu $12\\,000\\text{ €}$. Avec un taux d'IS de $25\\,\\%$, quel flux net de trésorerie lié à la cession faut-il ajouter en $t = 4$ ?"
    options:
      - "$12\\,000\\text{ €}$"
      - "$3\\,000\\text{ €}$"
      - "$9\\,000\\text{ €}$"
      - "$15\\,000\\text{ €}$"
    reponse_index: 2
    explication: "La plus-value de cession est $PV = \\text{Prix de cession} - VNC = 12\\,000 - 0 = 12\\,000\\text{ €}$. Elle supporte l'IS à $25\\,\\%$, soit $3\\,000\\text{ €}$ d'impôt. La valeur résiduelle nette d'IS est donc $12\\,000 - 3\\,000 = 9\\,000\\text{ €}$."
  - question: "Pour un projet d'investissement initial $I_0 = 50\\,000\\text{ €}$, les $FNT$ actualisés cumulés atteignent $42\\,000\\text{ €}$ fin année 2 et $58\\,000\\text{ €}$ fin année 3. Quel est le $DRCI$ (base $12$ mois) ?"
    options:
      - "2 ans et 6 mois"
      - "2 ans et 3 mois"
      - "3 ans et 6 mois"
      - "2 ans et 8 mois"
    reponse_index: 0
    explication: "Le $FNT$ actualisé de l'année 3 vaut $58\\,000 - 42\\,000 = 16\\,000\\text{ €}$. Il manque $50\\,000 - 42\\,000 = 8\\,000\\text{ €}$ au début de l'année 3. Fraction $= 8\\,000 / 16\\,000 = 0{,}5\\text{ an} = 6\\text{ mois}$. Le $DRCI$ est exactement de 2 ans et 6 mois."
  - question: "Pour un projet standard, on obtient $VAN(12\\,\\%) = +4\\,500\\text{ €}$ et $VAN(15\\,\\%) = -1\\,500\\text{ €}$. Quelle est l'estimation du $TRI$ par interpolation linéaire ?"
    options:
      - "$14{,}25\\,\\%$"
      - "$13{,}50\\,\\%$"
      - "$12{,}75\\,\\%$"
      - "$14{,}75\\,\\%$"
    reponse_index: 0
    explication: "$TRI \\approx 12\\,\\% + (15\\,\\% - 12\\,\\%) \\times \\frac{4\\,500}{4\\,500 - (-1\\,500)} = 12\\,\\% + 3\\,\\% \\times \\frac{4\\,500}{6\\,000} = 12\\,\\% + 2{,}25\\,\\% = 14{,}25\\,\\%$."
  - question: "Deux projets mutuellement exclusifs $A$ et $B$ exigent le même capital initial. À $k = 8\\,\\%$, $VAN_A = 24\\,000\\text{ €}$ ($TRI_A = 14\\,\\%$) et $VAN_B = 19\\,000\\text{ €}$ ($TRI_B = 17\\,\\%$). Lequel retenir ?"
    options:
      - "Le projet $B$, car son $TRI$ ($17\\,\\%$) est supérieur à celui de $A$."
      - "Le projet $A$, car sa $VAN$ est plus élevée et maximise la valeur de l'entreprise."
      - "Aucun des deux, car les critères sont contradictoires."
      - "Le projet $B$, car il récupère le capital plus vite."
    reponse_index: 1
    explication: "Lorsque deux projets mutuellement exclusifs donnent un classement opposé entre $VAN$ et $TRI$, la $VAN$ est le critère théoriquement supérieur : elle mesure la création nette de valeur en euros au coût du capital $k = 8\\,\\%$."
  - question: "Un projet génère des $FNT$ annuels constants de $30\\,000\\text{ €}$ pendant $5$ ans pour un investissement $I_0 = 110\\,000\\text{ €}$ au taux $k = 10\\,\\%$. Sachant que $\\frac{1 - 1{,}1^{-5}}{0{,}1} \\approx 3{,}7908$, quelle est sa $VAN$ ?"
    options:
      - "$+3\\,724\\text{ €}$"
      - "$-3\\,724\\text{ €}$"
      - "$+40\\,000\\text{ €}$"
      - "$+11\\,372\\text{ €}$"
    reponse_index: 0
    explication: "La somme des flux constants actualisés vaut $30\\,000 \\times 3{,}7908 = 113\\,724\\text{ €}$. En retranchant $I_0 = 110\\,000\\text{ €}$, on obtient $VAN = 113\\,724 - 110\\,000 = +3\\,724\\text{ €}$."
  - question: "Comment compare-t-on deux projets mutuellement exclusifs $X$ (durée $3$ ans, $VAN_X = 20\\,000\\text{ €}$) et $Y$ (durée $6$ ans, $VAN_Y = 32\\,000\\text{ €}$) au taux $k = 10\\,\\%$ ?"
    options:
      - "On retient directement $Y$ car $32\\,000 > 20\\,000$."
      - "On divise la $VAN$ de chaque projet par sa durée en années ($20\\,000/3$ vs $32\\,000/6$)."
      - "On calcule l'annuité équivalente de chaque projet (ou la $VAN$ sur $6$ ans avec renouvellement de $X$)."
      - "On retient celui dont le $TRI$ est le plus faible."
    reponse_index: 2
    explication: "Comparer des projets de durées inégales exige de les ramener au même horizon (PPCM = $6$ ans en renouvelant $X$ en $t=3$) ou de calculer leur Annuité Équivalente ($AE$). Diviser simplement par la durée ignore l'actualisation."
---

## L'essentiel en 5 points

1. **Logique d'investissement** : Décider d'investir revient à comparer une dépense initiale $I_0$ (acquisition + installation + $\Delta BFRE_0$) à la somme actualisée au coût du capital $k$ des **Flux Nets de Trésorerie ($FNT$)** futurs générés par le projet.
2. **Construction des $FNT$** : On raisonne en flux **d'exploitation et nets d'impôt** (hors frais financiers d'emprunt déjà intégrés dans $k$), en ajoutant les variations de $BFRE$ et la valeur résiduelle nette d'IS en fin de vie.
3. **Critère roi — la $VAN$** : Un projet est économiquement créateur de valeur si $VAN > 0$ ; entre deux projets mutuellement exclusifs de même durée, celui ayant la $VAN$ la plus forte prime toujours.
4. **Critères complémentaires** : Le **$TRI$** mesure la rentabilité intrinsèque maximale tolérable ($TRI > k$), l'**$IP$** mesure l'efficience par euro investi ($IP > 1$), et le **$DRCI$** mesure le risque/liquidité en temps de récupération actualisé.
5. **Arbitrages complexes** : En cas de tailles initiales différentes ($IP$) ou de durées de vie inégales (**Annuité Équivalente** ou **PPCM**), la comparaison directe des $VAN$ brutes doit être ajustée.

---

## 1. Paramètres financiers d'un projet d'investissement

:::definition Investissement et horizon d'évaluation
En finance d'entreprise, un **projet d'investissement** consiste à engager immédiatement des ressources financières ($t = 0$) dans l'espoir d'encaisser des flux de trésorerie futurs nets ($t = 1, \dots, n$) supérieurs au coût des capitaux investis.
:::

Un dossier d'investissement en L3 repose sur **4 paramètres fondamentaux** :

| Paramètre | Contenu financier exact | Traitement dans le tableau des flux |
| :--- | :--- | :--- |
| **Capital investi ($I_0$)** | Prix d'achat HT + frais accessoires (livraison, installation, formation initiale) | Décaissement en $t = 0$ (base amortissable) |
| **Variation de $BFRE$ ($\Delta BFRE$)** | Besoin en fonds de roulement d'exploitation généré par le surcroît d'activité | Décaissement lors de la hausse ; **récupération intégrale en $t = n$** |
| **Durée de vie ($n$)** | Horizon économique retenu pour l'évaluation | Borne supérieure $n$ (pas toujours égale à la durée comptable) |
| **Valeur résiduelle ($VR$)** | Prix de cession estimé de l'équipement en fin de projet ($t = n$) | Encaissement en $t = n$ **net d'impôt sur la plus-value** |

:::vigilance Pièges classiques sur les flux initiaux et terminaux
- **Coûts irrécupérables (*sunk costs*)** : Une étude de marché déjà payée avant la décision ne doit **jamais** être incluse dans $I_0$.
- **Coût d'opportunité** : Si le projet utilise un local déjà détenu qui pourrait être loué ou vendu, la perte de loyer net d'IS (ou le prix de cession net) doit être intégrée comme un décaissement.
- **TVA** : Sauf mention contraire (entreprise non assujettie), tous les flux d'investissement et d'exploitation sont calculés **Hors Taxes (HT)**.
- **Financement** : Les intérêts d'emprunt et remboursements de dette sont **exclus** du calcul des $FNT$ économiques, car le coût du financement est déjà reflété dans le taux d'actualisation ($k = CMPC$).
:::

---

## 2. Détermination de la $CAF_{\text{expl}}$ et des $FNT$

La capacité d'autofinancement d'exploitation ($CAF_{\text{expl}}$) traduit le surplus de trésorerie potentiel dégagé chaque année par l'exploitation du projet après impôt sur les sociétés ($\tau_{IS}$).

:::formule Capacité d'Autofinancement d'Exploitation ($CAF_{\text{expl}}$)
Deux écritures strictement équivalentes permettent de calculer la $CAF_{\text{expl}}$ :

$$CAF_{\text{expl}} = (EBE - DAP) \times (1 - \tau_{IS}) + DAP = EBE \times (1 - \tau_{IS}) + DAP \times \tau_{IS}$$

**Légende des variables :**
- $EBE$ : Excédent Brut d'Exploitation annuel du projet ($\text{CA HT} - \text{achats} - \text{charges externes} - \text{charges de personnel}$, en €).
- $DAP$ : Dotations aux Amortissements et Provisions liées à l'investissement (en €).
- $\tau_{IS}$ : Taux d'impôt sur les sociétés (taux normal français usuel : $25\,\%$ soit $0{,}25$).
- $DAP \times \tau_{IS}$ : **Économie d'impôt sur amortissement** (*tax shield*).

**Exemple chiffré résolu pas à étape :**
Un équipement acquis $100\,000\text{ €}$ HT est amorti en linéaire sur $4$ ans. Il génère un $EBE$ annuel de $55\,000\text{ €}$ avec $\tau_{IS} = 25\,\%$.
1. Calcul de l'annuité d'amortissement : $DAP = \frac{100\,000}{4} = 25\,000\text{ €}$.
2. Calcul du résultat d'exploitation avant impôt : $RE = 55\,000 - 25\,000 = 30\,000\text{ €}$.
3. Calcul de l'IS : $IS = 30\,000 \times 0{,}25 = 7\,500\text{ €}$.
4. Résultat net d'exploitation : $RN = 30\,000 - 7\,500 = 22\,500\text{ €}$.
5. Réintégration des DAP (charge non décaissée) : $CAF_{\text{expl}} = 22\,500 + 25\,000 = \mathbf{47\,500\text{ €}}$.
*(Vérification par la formule raccourcie : $55\,000 \times 0{,}75 + 25\,000 \times 0{,}25 = 41\,250 + 6\,250 = 47\,500\text{ €}$.)*
:::

### Passage de la $CAF_{\text{expl}}$ aux Flux Nets de Trésorerie ($FNT_t$)

```mermaid
flowchart LR
    EBE["EBE annuel"] --> RE["Résultat d'Exploitation (EBE - DAP)"]
    RE --> RN["Résultat Net (RE × (1 - τ_IS))"]
    RN --> CAF["CAF_expl (RN + DAP)"]
    CAF --> FNT["FNT_t = CAF_expl - ΔBFRE_t - I_t + VR_nette"]
    BFRE["Récupération BFRE (en t = n)"] --> FNT
    VR["VR nette d'IS (en t = n)"] --> FNT
```

:::formule Valeur Résiduelle Nette d'IS ($VR_{\text{nette}}$)
En fin de projet ($t = n$), la revente éventuelle du bien génère une plus-value (ou moins-value) imposable :

$$VR_{\text{nette}} = VR_{\text{brute}} - (VR_{\text{brute}} - VNC_n) \times \tau_{IS}$$

**Légende :** $VR_{\text{brute}}$ = prix de cession HT en $t = n$ ; $VNC_n$ = Valeur Nette Comptable en $t = n$ ($I_0 - \sum DAP$).

**Exemple chiffré :** L'équipement de $100\,000\text{ €}$ est totalement amorti au bout de 4 ans ($VNC_4 = 0\text{ €}$) et revendu $8\,000\text{ €}$ HT.
- Plus-value $= 8\,000 - 0 = 8\,000\text{ €}$ ; Impôt sur plus-value $= 8\,000 \times 0{,}25 = 2\,000\text{ €}$.
- $VR_{\text{nette}} = 8\,000 - 2\,000 = \mathbf{6\,000\text{ €}}$.
:::

---

## 3. Les 4 critères de choix d'investissement

### A. La Valeur Actuelle Nette ($VAN$)

:::definition Valeur Actuelle Nette ($VAN$)
La **$VAN$** mesure l'enrichissement net absolu (en euros d'aujourd'hui, $t=0$) apporté par le projet après remboursement du capital investi et rémunération des apporteurs de capitaux au taux exigé $k$.
- Si **$VAN > 0$** : le projet crée de la valeur $\Rightarrow$ **accepter**.
- Si **$VAN < 0$** : le projet détruit de la valeur $\Rightarrow$ **rejeter**.
:::

:::formule Valeur Actuelle Nette ($VAN$)
**Cas général :**
$$VAN = -I_0 + \sum_{t=1}^{n} \frac{FNT_t}{(1 + k)^t} = -I_0 + \sum_{t=1}^{n} FNT_t (1 + k)^{-t}$$

**Cas particulier des $FNT$ annuels constants ($FNT_t = a$ pour $t=1,\dots,n$) :**
$$VAN = -I_0 + a \times \frac{1 - (1 + k)^{-n}}{k}$$

**Légende :**
- $I_0$ : décaissement total en $t = 0$ (équipement + $\Delta BFRE_0$, en €).
- $FNT_t$ : flux net de trésorerie de l'année $t$ (en €).
- $k$ : coût du capital / taux d'actualisation exigé (en décimal, ex : $0{,}10$ pour $10\,\%$).
- $n$ : durée de vie du projet (en années).

**Exemple chiffré (suite du fil rouge avec $\Delta BFRE_0 = 10\,000\text{ €}$ et $k = 10\,\%$) :**
- Décaissement initial : $I_0 = 100\,000 + 10\,000 = 110\,000\text{ €}$.
- $FNT_1 = FNT_2 = FNT_3 = 47\,500\text{ €}$.
- $FNT_4 = 47\,500 + 10\,000\text{ (récup. BFRE)} + 6\,000\text{ (VR nette)} = 63\,500\text{ €}$.
- Actualisation à $10\,\%$ :
  - $t=1 : 47\,500 \times 1{,}1^{-1} = 43\,181{,}82\text{ €}$
  - $t=2 : 47\,500 \times 1{,}1^{-2} = 39\,256{,}20\text{ €}$
  - $t=3 : 47\,500 \times 1{,}1^{-3} = 35\,687{,}45\text{ €}$
  - $t=4 : 63\,500 \times 1{,}1^{-4} = 43\,371{,}35\text{ €}$
- Somme des flux actualisés $= 161\,496{,}82\text{ €}$.
- $VAN = -110\,000 + 161\,496{,}82 = \mathbf{+51\,496{,}82\text{ €} > 0}$ $\Rightarrow$ Projet très rentable.
:::

### B. Le Taux de Rentabilité Interne ($TRI$)

:::formule Taux de Rentabilité Interne ($TRI$) et interpolation linéaire
Le **$TRI$** (noté $r^*$) est le taux d'actualisation qui annule la $VAN$ :

$$VAN(TRI) = -I_0 + \sum_{t=1}^{n} FNT_t (1 + TRI)^{-t} = 0$$

Pour estimer le $TRI$ à la calculatrice ou en partiel, on encadre $0$ entre deux taux proches $r_1 < r_2$ tels que $VAN(r_1) > 0$ et $VAN(r_2) < 0$, puis on applique l'**interpolation linéaire** :

$$TRI \approx r_1 + (r_2 - r_1) \times \frac{VAN(r_1)}{VAN(r_1) - VAN(r_2)}$$

**Exemple chiffré (suite du fil rouge) :**
- À $r_1 = 28\,\%$ : $VAN(28\,\%) = -110\,000 + 37\,109{,}38 + 28\,991{,}70 + 22\,649{,}77 + 23\,655{,}59 = +2\,406{,}44\text{ €}$.
- À $r_2 = 30\,\%$ : $VAN(30\,\%) = -110\,000 + 36\,538{,}46 + 28\,106{,}51 + 21\,620{,}39 + 22\,233{,}11 = -1\,501{,}53\text{ €}$.
- $TRI \approx 28\,\% + (30\,\% - 28\,\%) \times \frac{2\,406{,}44}{2\,406{,}44 - (-1\,501{,}53)} = 28\,\% + 2\,\% \times \frac{2\,406{,}44}{3\,907{,}97} = \mathbf{29{,}23\,\%}$.
Comme $TRI = 29{,}23\,\% > k = 10\,\%$, le projet dispose d'une marge de sécurité de $19{,}23$ points de taux.
:::

### C. L'Indice de Profitabilité ($IP$) et le Délai de Récupération ($DRCI$)

:::formule Indice de Profitabilité ($IP$) et $DRCI$
$$IP = \frac{\sum_{t=1}^{n} FNT_t (1+k)^{-t}}{I_0} = 1 + \frac{VAN}{I_0}$$

- **Règle :** On accepte le projet si $IP > 1$. L'$IP$ est particulièrement utile en situation de **rationnement du capital** (budget limité à répartir entre plusieurs projets).
- **Exemple :** $IP = \frac{161\,496{,}82}{110\,000} = \mathbf{1{,}468}$ (chaque euro investi génère $1{,}468\text{ €}$ en valeur actuelle, soit $+0{,}468\text{ €}$ net).

Pour le **$DRCI$** (Délai de Récupération du Capital Investi actualisé), on cumule les $FNT_t$ actualisés jusqu'à atteindre $I_0$ :

$$DRCI = m + \frac{I_0 - \sum_{t=1}^{m} FNT_t^{\text{act}}}{FNT_{m+1}^{\text{act}}}$$

où $m$ est la dernière année entière avant la récupération complète.
:::

#### Tableau de synthèse du projet fil rouge ($k = 10\,\%$)

| Période | $FNT_t$ (€) | Coefficient $(1{,}1)^{-t}$ | $FNT_t$ actualisé (€) | Cumul actualisé (€) |
| :---: | :---: | :---: | :---: | :---: |
| $t = 0$ | $-110\,000{,}00$ | $1{,}0000$ | $-110\,000{,}00$ | $-110\,000{,}00$ |
| $t = 1$ | $+47\,500{,}00$ | $0{,}9091$ | $+43\,181{,}82$ | $-66\,818{,}18$ |
| $t = 2$ | $+47\,500{,}00$ | $0{,}8264$ | $+39\,256{,}20$ | $-27\,561{,}98$ |
| $t = 3$ | $+47\,500{,}00$ | $0{,}7513$ | $+35\,687{,}45$ | $+8\,125{,}47$ |
| $t = 4$ | $+63\,500{,}00$ | $0{,}6830$ | $+43\,371{,}35$ | **$+51\,496{,}82$ ($= VAN$)** |

Calcul précis du $DRCI$ : le cumul passe de négatif à positif au cours de l'année $3$ ($m = 2$).
- Fraction d'année $= \frac{27\,561{,}98}{35\,687{,}45} \approx 0{,}7723\text{ an}$.
- En mois (base $12$ mois) : $0{,}7723 \times 12 = 9{,}268\text{ mois}$ $\Rightarrow$ $9\text{ mois}$ et $0{,}268 \times 30 \approx 8\text{ jours}$.
- **$DRCI = 2\text{ ans, } 9\text{ mois et } 8\text{ jours}$**.

---

## 4. Arbitrages entre projets concurrents et fondements théoriques

:::auteur Irving Fisher (1930) — *The Theory of Interest*
Irving Fisher pose les bases modernes de l'actualisation et du **théorème de séparation** : dans un marché financier parfait, le critère de la Valeur Actuelle Nette permet d'évaluer objectivement la pertinence d'un investissement indépendamment des préférences intertemporelles des dirigeants et du choix de financement.
:::

### Tableau comparatif des 4 critères

| Critère | Nature | Règle d'acceptation | Atout principal | Limite majeure |
| :--- | :--- | :--- | :--- | :--- |
| **$VAN$** | Absolu (€) | $VAN > 0$ | Mesure exacte de la création de richesse | Dépend de l'échelle ($I_0$) et de la durée ($n$) |
| **$TRI$** | Relatif (%) | $TRI > k$ | Indépendant du taux $k$ pour le calcul ; intuitif | Hypothèse irréaliste de réinvestissement au $TRI$ ; TRI multiples possibles si flux non conventionnels |
| **$IP$** | Ratio | $IP > 1$ | Classe les projets sous contrainte de budget | Peut contredire la $VAN$ si tailles différentes |
| **$DRCI$** | Temps | $DRCI \le \text{seuil}$ | Mesure l'exposition au risque et la liquidité | Ignore tous les flux postérieurs à la récupération |

:::vigilance Conflits entre critères : comment trancher au partiel ?
1. **Conflit $VAN$ vs $TRI$ (même taille, même durée)** : Le profil des flux diffère (un projet encaisse tôt, l'autre plus tard). **Toujours retenir la $VAN$** (au coût du capital $k$, la courbe de $VAN$ du projet le plus riche passe au-dessus avant le *taux d'indifférence de Fisher*).
2. **Projets de montants initiaux différents ($I_{0,A} \neq I_{0,B}$)** : Sous contrainte budgétaire stricte, privilégier l'**$IP$** (ou optimiser le couple de projets maximisant $\sum VAN$). Sans contrainte budgétaire, la **$VAN$** reste prioritaire.
3. **Projets de durées de vie différentes ($n_A \neq n_B$)** : Calculer l'**Annuité Équivalente ($AE$)** :
   $$AE = \frac{VAN \times k}{1 - (1 + k)^{-n}}$$
   ou aligner sur le PPCM des durées en supposant le renouvellement à l'identique.
:::

:::exemple Cas de synthèse — Arbitrage de durées inégales par l'Annuité Équivalente
Une PME hésite entre deux lignes de production mutuellement exclusives au taux $k = 10\,\%$ :
- **Ligne Alpha** ($n_A = 3\text{ ans}$) : $VAN_A = 24\,000\text{ €}$
- **Ligne Bêta** ($n_B = 5\text{ ans}$) : $VAN_B = 34\,000\text{ €}$

**Résolution étape par étape :**
1. On ne peut pas comparer $24\,000\text{ €}$ sur 3 ans à $34\,000\text{ €}$ sur 5 ans.
2. Calcul des annuités équivalentes ($AE$) :
   - $AE_{\text{Alpha}} = \frac{24\,000 \times 0{,}10}{1 - 1{,}10^{-3}} = \frac{2\,400}{0{,}248685} = \mathbf{9\,650{,}76\text{ €/an}}$
   - $AE_{\text{Bêta}} = \frac{34\,000 \times 0{,}10}{1 - 1{,}10^{-5}} = \frac{3\,400}{0{,}379079} = \mathbf{8\,969{,}11\text{ €/an}}$
3. **Conclusion** : Bien que sa $VAN$ brute soit plus faible, la **Ligne Alpha** crée davantage de valeur par année d'exploitation ($9\,650{,}76\text{ €} > 8\,969{,}11\text{ €}$) et doit être privilégiée en cas de renouvellement continu de l'activité.
:::
