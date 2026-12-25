# Plan : remettre kingconv.com en ligne

Rédigé le 24 décembre 2026. Rien n'est encore développé.
À lire aussi : [avancement](STATUS.md), [contrat de l'API des cours](rates-api.md), [audit du legacy](legacy-audit.md).

## 0. Comment exécuter ce plan

1. Lire `CLAUDE.md`, puis `docs/STATUS.md` : reprendre à la première phase non cochée.
2. Avancer dans l'ordre des phases (section 11). L'objectif est atteint quand les **phases 0 à 4** sont terminées et que le site complet tourne sur `github.io`. La phase 5 (mise en ligne sur `kingconv.com`) attend une demande explicite du propriétaire, la phase 6 est hors objectif.
3. Une PR par phase au minimum, plus si c'est plus lisible, avec des commits atomiques. Chaque PR met à jour `docs/STATUS.md`.
4. Ne merger que si la CI est verte **et** si le propriétaire l'a autorisé dans la session. Sinon, laisser la PR ouverte et continuer la suite sur la même branche.
5. Une phase est terminée quand son critère « Terminé quand » a été **vérifié**, pas supposé. Noter la preuve (commande, mesure) dans la PR.
6. Si une action du propriétaire bloque (section 14), la signaler dans la réponse et dans `STATUS.md`, puis avancer sur tout ce qui n'en dépend pas. Ne pas contourner.
7. Les choix de ce plan sont faits : ne pas les rouvrir. Si l'un se révèle impossible, prendre l'alternative la plus simple qui respecte `CLAUDE.md` et la noter dans « Points ouverts ».

L'ordre de priorité en cas de conflit : exactitude des conversions et des cours, légèreté des pages, puis tout le reste.

## 1. Ce qu'on construit

Un convertisseur d'unités et de devises, rapide, 100 % statique, dans un maximum de langues.

**Dans la V1**
- mesures : longueur, superficie, volume, masse, température, vitesse, pression, force du vent (Beaufort) ;
- devises : 66 devises en circulation, avec un cours mis à jour chaque jour ;
- 48 langues au lancement complet, publiées par vagues.

**Pas dans la V1** : fuseaux horaires, tailles de vêtements, historique des cours, énergie, données informatiques, consommation de carburant. L'architecture doit permettre de les ajouter sans rien casser.

**Décisions prises**
- des pages les plus légères possible : c'est un critère de choix, pas une finition ;
- un seul domaine, sans sous-domaine : `https://kingconv.com/{lang}/…` ;
- des URL en anglais dans toutes les langues ;
- aucune correspondance avec les URL de l'ancien site.

## 2. Architecture

```
mataf.io (JSON) ─> GitHub Actions, une fois par jour et à chaque push sur main
                     1. récupère et valide les cours
                     2. build Astro avec Bun
                     3. tests et contrôle du budget
                     4. déploie sur GitHub Pages
                     5. vide le cache Cloudflare
                                    │
visiteur ──> Cloudflare (cache) ──> GitHub Pages
```

### Stack

| Besoin | Choix | Pourquoi |
|---|---|---|
| Runtime, paquets, tests unitaires | Bun | Demandé, et rapide |
| Générateur de site | Astro, sortie statique | Très documenté, bien connu des LLM, zéro JS par défaut |
| Langage | TypeScript strict | Les erreurs de données se voient au build |
| Style | CSS natif avec variables | Léger, pas de classes répétées sur 20 000 pages |
| Interactivité | Un custom element en TypeScript | Un champ, deux listes, un résultat : pas besoin de framework |
| Tests navigateur | Playwright | Standard |
| Lint et format | Biome | Un seul outil, rapide |

Test réalisé avant d'écrire ce plan, sur 4 cœurs, avec des pages simples (tableau de 40 lignes, 50 liens de langue) et Astro 7.5.3 :

| Cas | Temps total |
|---|---|
| 5 000 pages, Bun | 4,1 s |
| 5 000 pages, Node | 4,7 s |
| 20 000 pages, Bun | 9,9 s |

Les vraies pages seront plus lourdes, mais la marge est large : le build ne sera pas le goulot.

### Organisation du repo

```
src/
  data/units/        une définition par catégorie (facteurs, sources)
  data/currencies.ts devises publiées, décimales, paires mises en avant
  data/locales.ts    langues, sens d'écriture, statut de publication
  lib/convert/       moteur de conversion, sans dépendance au DOM
  lib/rates/         lecture et validation des cours
  i18n/{lang}/       textes et fichier de relecture
  components/ layouts/ pages/
  assets/            dessins de la mascotte (un seul SVG) et nom du site
scripts/             fetch-rates, check-i18n, check-budget
tests/
docs/
.github/workflows/
```

## 3. URL

Les segments ne sont jamais traduits. Les codes de devise restent en majuscules (codes ISO), les unités utilisent un identifiant court en minuscules.

| Page | URL | Exemple |
|---|---|---|
| Choix de langue | `/` | `/` |
| Accueil d'une langue | `/{lang}/` | `/fr/` |
| Catégorie | `/{lang}/{category}/` | `/fr/length/` |
| Paire d'unités | `/{lang}/{category}/{from}-{to}/` | `/fr/length/km-mi/` |
| Devises | `/{lang}/currency/` | `/fr/currency/` |
| Une devise | `/{lang}/currency/{CODE}/` | `/fr/currency/EUR/` |
| Paire de devises | `/{lang}/currency/{FROM}-{TO}/` | `/fr/currency/EUR-USD/` |
| Pages légales et à propos | `/{lang}/{page}/` | `/fr/about/` |

- Catégories : `length`, `area`, `volume`, `mass`, `temperature`, `speed`, `pressure`, `wind-force`, `currency`.
- Codes de langue BCP 47 en minuscules dans l'URL : `fr`, `pt`, `zh-hans`, `zh-hant`. Les attributs `lang` et `hreflang` gardent la casse standard (`zh-Hans`).
- Identifiants d'unité : lettres et chiffres seulement, **jamais de tiret**, puisqu'il sépare les deux unités.
- Toujours un slash final : GitHub Pages redirige sinon.
- Une URL publiée ne change plus.
- `/` propose la langue du navigateur, mais ne redirige jamais de force.

## 4. Volume de pages

GitHub Pages limite un site publié à 1 Go, avec 100 Go de trafic par mois (limite souple) et 10 minutes par déploiement.
C'est la contrainte qui dimensionne tout : chaque page ajoutée est multipliée par le nombre de langues.

| Type de page | Par langue |
|---|---|
| Accueil | 1 |
| Catégories (8 mesures + devises) | 9 |
| Paires d'unités | 62 |
| Pages par devise | 66 |
| Paires de devises (191 paires, deux sens) | 382 |
| À propos, mentions légales, confidentialité | 3 |
| **Total** | **523** |

Pour 48 langues : **25 104 pages**, soit environ 300 Mo au maximum avec le budget de 12 Ko par page.

Mesuré après la refonte du design, avec les textes de la mascotte dans les 48 langues : **170,5 Mo** en tout. Une page pèse 6,6 Ko en moyenne et 10,6 Ko au plus.

Mesuré en phase 4, avant cette refonte : **122,3 Mo** en tout, soit 2,5 Mo par langue. Une page pèse 4,7 Ko en moyenne et 9,6 Ko au plus (les devises en thaï), les écritures non latines étant plus lourdes.

La CI alerte à 400 Mo et bloque à 600 Mo. Générer toutes les paires possibles (66 × 65 par langue) est exclu : près de 206 000 pages, soit environ 2,5 Go, au-delà de la limite. Le convertisseur, lui, accepte n'importe quelle combinaison ; seules les pages dédiées sont limitées. On en ajoutera selon les données de Search Console.

## 5. Devises

### Source

mataf.io, via une **nouvelle API JSON** à créer. Le format attendu est décrit dans [rates-api.md](rates-api.md).

En attendant, le développement utilise une fixture au même format, et la production le flux XML actuel. L'API n'est donc bloquante à aucun moment.

Le flux XML actuel (`https://www.mataf.io/api/conv/app/v1/iphone`) a été vérifié le 24 décembre 2026. Il contient les 66 devises retenues, mais il mélange 210 codes dont beaucoup d'obsolètes, donne la même date à toutes les devises, et n'a pas BYN, MRU, SLE, STN, VES, XCG ni ZWG. Le SSP y paraît faux (130 pour 1 USD).

### Devises retenues

66 devises **en circulation**, classées par audience décroissante dans chaque groupe.

| Critère | Devises |
|---|---|
| Les 50 plus recherchées | EUR, USD, TRY, IDR, THB, RUB, IRR, XOF, INR, BAM, COP, CHF, VND, UAH, SAR, MYR, GBP, CLP, UZS, SYP, CNY, BDT, AFN, BRL, PKR, MXN, PEN, RSD, RON, LAK, CUP, AED, CAD, NGN, ILS, TJS, AZN, KZT, TWD, MAD, KGS, UGX, MMK, ARS, PLN, KPW, NOK, MZN, AMD, IQD |
| Pays importants, hors des 50 premières (16) | AUD, JPY, HUF, KRW, XAF, EGP, SEK, ZAR, HKD, PHP, DZD, SGD, CZK, DKK, QAR, NZD |

- Source : un export Search Console privé de mataf.net, du 22 octobre au 22 décembre 2026.
- Le second groupe rassemble les devises des grandes économies, plus XAF pour l'Afrique centrale.
- Exclus malgré une demande réelle : les devises qui n'ont plus cours (surtout le sucre équatorien, ECS), les métaux précieux et les cryptomonnaies.
- À ajouter en premier si on élargit : DOP, GHS, BND, GEL, KWD, et VES dès que l'API le fournit.
- Cinq langues prévues restent sans leur devise locale : islandais (ISK), albanais (ALL), macédonien (MKD), biélorusse (BYN) et swahili (TZS).
- Pour IRR, SYP, CUP, KPW et MMK, le cours officiel peut être très éloigné du marché réel. La page devra le dire.

La sélection vivra dans `src/data/currencies.ts`, sous forme de **liste blanche ordonnée**. Un code absent de la liste n'apparaît jamais sur le site, même si l'API le renvoie. L'ordre d'affichage pourra varier selon la langue.

### Paires qui ont leur page

- Toutes les devises face au dollar et à l'euro : 129 paires.
- 62 paires régionales recherchées, sans dollar ni euro : IDR-SAR, IRR-TRY, IDR-MYR, LAK-THB, BAM-CHF, SYP-TRY, MYR-THB, IDR-TWD, IRR-UAH, MMK-THB, AFN-TRY, RUB-UZS, CNY-THB, RUB-UAH, BAM-RSD, RUB-TJS, HKD-IDR, AMD-RUB, BDT-INR, THB-VND, IDR-IRR, RUB-XOF, AED-IDR, NOK-THB, KRW-THB, KGS-UZS, RUB-THB, IDR-IQD, TRY-UZS, AZN-RUB, KPW-TRY, IDR-TRY, MZN-ZAR, KZT-RUB, AED-RUB, JPY-THB, INR-SAR, RON-XOF, INR-MYR, IDR-SGD, RUB-TRY, BAM-CAD, CNY-IDR, IQD-TRY, TWD-VND, IDR-RUB, CNY-VND, AFN-IRR, NGN-XOF, HUF-UAH, IDR-SYP, BDT-IRR, HUF-XOF, BAM-NOK, KZT-UZS, RSD-RUB, IDR-KPW, EGP-IDR, THB-TRY, PLN-RUB, BAM-TRY, BRL-CHF.

Soit 191 paires, chacune dans les deux sens. Les paires régionales pèsent lourd : entre devises en circulation, la plus recherchée est IDR-SAR, devant EUR-USD.

**Les chiffres d'audience ne vont jamais dans ce repo**, qui est public : seulement les choix qui en découlent.

### Pipeline

`scripts/fetch-rates.ts` choisit sa source avec la variable `RATES_SOURCE` :

| Valeur | Usage |
|---|---|
| `fixture` | Développement et tests. Fichier au format du contrat, créé en phase 1 à partir d'un vrai relevé. **Interdite en production** |
| `xml` | Flux actuel de mataf.io, converti vers le format du contrat. Utilisée en production tant que l'API JSON n'existe pas |
| `json` | Nouvelle API, dès qu'elle est disponible. Rien d'autre ne change |

Règles de validation :

| Contrôle | Seuil | Si ça échoue |
|---|---|---|
| Réponse lisible, base EUR, USD présent | | Réponse rejetée |
| AED et SAR pour 1 USD | 3,6725 et 3,75, à 1 % près | Réponse rejetée |
| XOF pour 1 EUR | 655,957 à 0,1 % près | Réponse rejetée |
| DKK pour 1 EUR | 7,46 à 1 % près | Réponse rejetée |
| Valeur strictement positive | | Devise en échec |
| Âge du cours | 4 jours au plus | Devise en échec |
| Écart avec le dernier cours publié | 20 % au plus | Devise en échec |
| Nombre de devises en échec | 3 au plus | Réponse rejetée |

- **Devise en échec** : on garde son dernier cours publié, avec sa vraie date. Au-delà de 14 jours, la page affiche « cours indisponible » au lieu d'un chiffre.
- **Réponse rejetée** : on garde tous les derniers cours publiés.
- Dans les deux cas le site est déployé, puis le workflow finit en erreur pour prévenir le propriétaire.
- Le dernier cours publié se lit dans `/data/rates.json` du site en ligne. S'il n'existe pas encore, on saute le contrôle d'écart. Sans cours valide du tout, on ne déploie pas.
- Une vraie dévaluation peut dépasser 20 % : le lancement manuel du workflow accepte une liste de codes à laisser passer.

Les cours validés sont écrits dans le HTML et publiés dans `/data/rates.json`. La page relit ce fichier au chargement, au cas où le HTML vienne d'un cache plus ancien. Elle affiche la date du cours et précise qu'il est indicatif.

Le workflow planifié tourne une fois par jour, à une minute décalée (GitHub retarde les tâches lancées à l'heure pile). Le repo étant public, GitHub désactive les tâches planifiées après 60 jours sans activité : il faut une surveillance externe de l'âge de `rates.json`.

## 6. Conversions physiques

- Chaque unité a un facteur vers l'unité SI, avec sa **source** (BIPM, NIST) en commentaire. On ne reprend aucun chiffre du legacy.
- Les facteurs exacts le restent : 1 pouce = 0,0254 m, 1 livre = 0,45359237 kg.
- La température utilise des fonctions affines, Beaufort une table de seuils : c'est une échelle, pas une unité. Sous le zéro absolu, le convertisseur affiche un message avec la limite dans l'unité saisie, au lieu d'un résultat.
- L'allure (`minkm`) est l'inverse d'une vitesse : `min/km = 60 ÷ km/h`. Elle s'affiche en minutes et secondes (`5:30`) et se saisit ainsi ou en décimal (`5.5`). À la fin de la saisie, ou quand l'unité change, la valeur est réécrite au format de son unité : `7:30` min/km devient `7.5` km/h. Ses pages n'ont ni règle graduée ni calcul mental, qui supposent une proportion.
- Les unités ambiguës sont nommées sans raccourci : gallon américain ou impérial, tonne métrique ou *short ton*, once ou once liquide.
- L'arrondi se fait à l'affichage uniquement, jamais dans le calcul.
- La saisie accepte virgule et point, et les chiffres arabes, persans et devanagari.
- Tests : valeurs de référence pour chaque unité, et aller-retour A → B → A.

### Unités du convertisseur et paires qui ont leur page

Chaque paire a une page dans les deux sens : 31 paires, donc 62 pages.

| Catégorie | Identifiants d'unité | Paires avec page |
|---|---|---|
| `length` | `mm` `cm` `m` `km` `in` `ft` `yd` `mi` `nmi` | km-mi, m-ft, cm-in, m-yd, mm-in, km-nmi, cm-ft, ft-in |
| `area` | `cm2` `m2` `ha` `km2` `in2` `ft2` `yd2` `ac` `mi2` | m2-ft2, ha-ac, km2-mi2, m2-ha |
| `volume` | `ml` `cl` `l` `m3` `in3` `ft3` `ustsp` `ustbsp` `usfloz` `uscup` `uspt` `usqt` `usgal` `impfloz` `imppt` `impgal` | l-usgal, l-impgal, ml-usfloz, ml-uscup, m3-l |
| `mass` | `mg` `g` `kg` `t` `oz` `lb` `st` `uston` `impton` | kg-lb, g-oz, kg-st, t-uston |
| `temperature` | `c` `f` `k` `r` | c-f, c-k, f-k |
| `speed` | `ms` `kmh` `minkm` `mph` `kn` `fts` | kmh-mph, kmh-kn, ms-kmh, kmh-minkm |
| `pressure` | `pa` `hpa` `kpa` `bar` `atm` `psi` `mmhg` `inhg` | bar-psi, hpa-mmhg, bar-atm |
| `wind-force` | Beaufort 0 à 12 | Aucune : une seule page, avec la table des seuils en km/h, mph, nœuds et m/s |

### Contenu des pages

| Page | Contenu, dans l'ordre |
|---|---|
| Toutes | Barre des 9 catégories, titre, mascotte et sa bulle |
| Accueil d'une langue | Convertisseur, questions du quotidien avec leur réponse, conversions populaires avec leur résultat |
| Catégorie de mesures | Convertisseur vers toutes les unités à la fois, liens vers les paires, table des unités, courte explication |
| Paire d'unités | Convertisseur prérempli, table de 10 valeurs dans les deux sens, formule, règle de calcul mental quand il en existe une à moins de 2 % d'erreur, exemple, règle graduée double, lien vers le sens inverse et 4 conversions proches |
| Devises | Convertisseur, date des cours, liens vers les 66 devises |
| Une devise | Convertisseur, table face à 10 devises majeures, pays utilisateurs, liens vers ses paires |
| Paire de devises | Convertisseur prérempli, montant après les frais de la banque, table de 10 montants dans les deux sens, cours et cours inverse, date, lien vers le sens inverse et 4 paires proches |
| `about`, `legal`, `privacy` | Texte court. Éditeur : Arnaud Jeulin, site personnel. Hébergeur : GitHub, puis Cloudflare en intermédiaire après la mise en ligne. Contact : issues du repo GitHub, ne pas publier d'adresse mail |

Le convertisseur calcule pendant la saisie, dans les deux sens : on peut taper dans l'un ou l'autre champ. Il propose des montants courants, adaptés à l'unité de départ, copie le résultat, permet d'inverser les deux unités et annonce le résultat aux lecteurs d'écran. Les listes complètes se chargent au premier clic sur un sélecteur. Sans JavaScript, la page affiche le résultat et la table.

Style : les couleurs de l'ancien site (vert, jaune banane), clair et sombre selon le système, et une mascotte, un gorille roi redessiné pour ce site. Rien n'est repris des fichiers de l'ancien.

- La mascotte change d'accessoire selon la catégorie. Ses dix dessins, sa tête (le logo) et la banane tiennent dans un seul SVG, `src/assets/king.svg`, téléchargé une fois.
- Elle parle dans une bulle. Ses textes, comme ceux des blocs ajoutés avec elle (copie, frais, calcul mental, questions, bananes), sont **facultatifs** : une langue qui ne les a pas affiche la page sans eux. Le ton est décrit dans `docs/i18n/style-guide.md`.
- Tout ce qui est décoratif est dessiné en CSS ou dans ce SVG, jamais répété dans le HTML.

## 7. Langues et traductions

### Langues de lancement

| Vague | Langues |
|---|---|
| 1 | en, fr, es, tr, ru, id |
| 2 | th, sr, pt, hr, vi, uk, ro, bg, el, it, de, ar |
| 3 | hu, pl, ja, zh-hans, zh-hant, nl, cs, af, be, ca, cy, da, et, fa, fi, fil, ga, hi, is, lt, lv, mk, ms, mt, nb, sk, sl, sq, sv, sw |
| Ensuite | ko, he, bn, ur, ta, te, ka, hy, az, eu, gl, kk, uz… |

L'ordre suit l'audience observée sur mataf.net, complétée par quelques grandes langues que ce site ne propose pas forcément. Les vagues 1 à 3 font 48 langues et couvrent toutes celles de l'ancien site. Le coréen n'y était pas ; vu son potentiel, il peut passer devant.

### Variantes choisies

| Code | Variante |
|---|---|
| `en` | Anglais américain, avec les unités impériales nommées quand elles diffèrent |
| `es` | Espagnol neutre, compréhensible en Espagne et en Amérique latine |
| `pt` | Portugais du Brésil |
| `sr` | Serbe en alphabet latin (`lang="sr-Latn"`) |
| `zh-hans`, `zh-hant` | Chinois simplifié, chinois traditionnel de Taïwan |

La langue source des textes est l'anglais. Le français est relu comme les autres langues.

### Réduire ce qu'il y a à traduire

Les noms de devises et d'unités courantes viennent de **CLDR**, la base de référence d'Unicode. Les nombres et les dates passent par `Intl`. Les données CLDR sont figées par une dépendance : les langues connues d'`Intl` varient entre Bun, Node et les navigateurs, on l'a constaté dans nos tests.

Il reste à traduire l'interface, les titres, les descriptions et les textes d'explication.

### Écrire des textes traduisibles

Une phrase comme « Convertir des {unité} en {unité} » casse dans les langues à déclinaisons. Donc :
- pas de nom d'unité injecté au milieu d'une phrase ; on préfère « Kilomètre → mile » ou « km en mi » ;
- pluriels au format ICU ;
- chaque texte source a une note de contexte : où il s'affiche, longueur maximale, ton.

### Traduction puis relecture

Deux agents distincts, pour que le relecteur ne valide pas son propre travail.

1. **Le traducteur** reçoit les textes, le contexte, le glossaire et le guide de style de la langue.
2. **Le relecteur** part d'un contexte vierge. Il lit d'abord la traduction seule, comme un utilisateur natif, puis la compare à la source. Il vérifie :
   - le naturel : est-ce qu'un natif écrirait ça ?
   - le registre : tutoiement ou vouvoiement, constant dans toute la langue ;
   - la terminologie : noms d'unités, glossaire ;
   - la typographie : espaces, guillemets, sens d'écriture ;
   - les titres et descriptions : mots réellement cherchés, longueur.
3. Il rend un verdict par texte : `approved` ou `changes_requested`, avec la raison et une proposition.
4. Le traducteur corrige, et on recommence. Après trois allers-retours, le texte est signalé pour arbitrage humain.

Mise en pratique : la session qui exécute le plan lance ces agents elle-même, cinq langues en parallèle au plus. La CI ne traduit rien, elle vérifie. Aucune clé d'API n'est donc nécessaire. L'anglais source passe aussi par un relecteur.

Le verdict est stocké dans `src/i18n/{lang}/review.json`, avec l'empreinte du texte source **et** de la traduction. Si l'un des deux change, la validation tombe.

**La règle qui compte : une langue dont un texte n'est pas validé n'est pas publiée.** `scripts/check-i18n.ts` le contrôle en CI, ainsi que les clés manquantes et les variables oubliées.

Limite à garder en tête : pour les langues peu dotées (gallois, maltais, irlandais, swahili…), un agent relecteur est moins fiable. Une lecture par un natif reste souhaitable.

## 8. SEO

- Un titre, une description et un H1 propres à chaque page.
- `canonical` vers soi-même.
- Les `hreflang` vont **dans les sitemaps, pas dans le HTML** : réciproques entre langues publiées, avec `x-default` vers `/`. Dans la page, 48 liens ajouteraient environ 4,5 Ko à chaque fois.
- Un sitemap compressé par langue, réunis dans un index.
- Du contenu utile sur chaque page : résultat, formule, tableau de valeurs courantes, exemple, liens vers les conversions proches. Sans ça, des milliers de pages quasi identiques risquent d'être ignorées ou pénalisées.
- Données structurées : fil d'Ariane.
- Lancement par vagues. On surveille l'indexation, mais on n'attend pas Search Console pour publier la vague suivante.
- Tant que le site n'est pas sur `kingconv.com`, toutes les pages sont en `noindex`.

## 9. Légèreté et qualité

### Budget de poids

Point critique du projet. La CI mesure chaque page générée et bloque tout dépassement.

| Élément | Maximum |
|---|---|
| HTML d'une page, non compressé | 12 Ko |
| Première visite, tout compris, compressé | 25 Ko |
| JavaScript, compressé | 5 Ko |
| CSS, compressé | 4 Ko |
| Polices téléchargées, images matricielles, scripts tiers | 0 |

Comment on y arrive :
- polices système, icônes en SVG seulement si elles sont indispensables ;
- une feuille CSS et un script partagés, mis en cache un an ;
- les listes complètes (66 devises, 48 langues) ne sont pas écrites dans chaque page : elles sont chargées à la demande depuis un fichier partagé ;
- `hreflang` dans les sitemaps ;
- des tableaux courts, avec les valeurs utiles seulement.

### Autres objectifs

| Sujet | Objectif |
|---|---|
| LCP sur mobile | moins de 1 s |
| Lighthouse | 95 ou plus partout |
| Accessibilité | WCAG 2.2 AA, clavier et lecteur d'écran |
| Sans JavaScript | tableaux et formules restent lisibles |
| Droite à gauche | arabe et persan testés visuellement |

## 10. Hébergement

### GitHub Pages

Déploiement par GitHub Actions (`upload-pages-artifact` puis `deploy-pages`) : rien de généré n'est commité.

Avant la bascule du domaine, le site de test était servi sous `https://dauran.github.io/kingconv.com/`, donc dans un sous-dossier. Cette adresse redirige désormais vers `https://kingconv.com`. L'adresse et le chemin de base viennent de deux variables (`SITE_URL`, `BASE_PATH`) : aucun lien absolu en dur.

Le repo est **public**, ce qui rend Pages gratuit. Les identifiants de déploiement, comme le token Cloudflare, restent dans les secrets GitHub.

Comme la sortie est un simple dossier `dist/`, on peut changer d'hébergeur sans toucher au code.

### Cloudflare

| Réglage | Valeur |
|---|---|
| DNS | `kingconv.com` vers GitHub Pages, `www` redirigé vers la racine |
| SSL | `Full`. Des utilisateurs signalent des certificats GitHub Pages non renouvelés derrière le proxy : `Full (strict)` couperait alors le site |
| HTML | Mis en cache par une Cache Rule (Cloudflare ne le fait pas par défaut) : 1 jour côté Cloudflare, 10 minutes côté navigateur |
| `/_astro/*` | 1 an, `immutable` : les noms contiennent une empreinte |
| `/data/rates.json` | 15 minutes |
| Après déploiement | Purge du cache par API, avec un token limité à cette zone et à cette action |
| Browser Cache TTL | « Respect Existing Headers » : sinon Cloudflare impose 4 heures aux navigateurs, cours compris |
| Always Use HTTPS | Activé |
| Web Analytics (RUM), Rocket Loader, Email Obfuscation, Bot Fight Mode, NEL | Désactivés : ils ajoutent un script ou un cookie aux pages, ou font envoyer des rapports par le navigateur, ce que la page de confidentialité exclut |
| `language` | Redirigé vers `https://kingconv.com/en/` pendant 30 jours après la bascule, puis supprimé |

`language` est la seule redirection depuis l'ancien site. Celui-ci renvoyait la racine vers `www`, puis vers `language`, avec des redirections que les navigateurs gardent 30 jours. Sans cette exception, validée par le propriétaire, les visiteurs récents tomberaient sur une erreur.

L'ordre compte à la bascule : le SSL passe de `Flexible` à `Full` **avant** de réactiver le proxy, et la redirection de `www` n'est créée qu'**après** le changement de DNS. Dans l'autre sens, le site tourne en boucle.

La tâche de déploiement relit les derniers cours publiés sur `https://dauran.github.io/kingconv.com/data/rates.json`. GitHub redirige cette adresse vers le domaine dès qu'il est déclaré dans GitHub Pages, même sans certificat. Tant que le DNS pointe encore vers l'ancien site, la lecture échoue et rien n'est déployé : le DNS doit donc changer avant le premier déploiement en adresse de production.

## 11. Étapes

Chaque phase se termine par un résultat vérifiable. On ne passe pas à la suivante avant.

### Phase 0 : fondations
- Ajouter un scan de secrets en CI. Actions A1 et A2 du propriétaire.
- Initialiser Bun, Astro, TypeScript, Biome, avec des versions figées. Si `astro check` ne supporte pas la dernière version de TypeScript, prendre la plus récente compatible.
- CI sur chaque PR : lint, types, tests, build, contrôle du poids (`check-budget`).
- Déployer une page de test sur GitHub Pages, sans toucher au domaine.
- Mettre à jour `CLAUDE.md` avec les commandes réelles.

**Terminé quand** : une PR passe la CI et `main` se déploie tout seul.

### Phase 1 : moteur de conversion et cours
- Définir les unités avec leurs sources, écrire le moteur et ses tests.
- Créer la fixture, puis `fetch-rates` avec les sources `fixture`, `xml` et `json`, et sa validation.
- Créer la liste blanche des devises et la liste des paires (section 5).
- Ajouter la tâche quotidienne, avec la source `xml`.

**Terminé quand** : chaque unité a une valeur de référence testée, chaque règle de validation a un test qui la fait échouer, et la tâche planifiée publie de vrais cours sur le site de test.

### Phase 2 : le site en anglais et en français
- Design (mobile d'abord, clair et sombre), convertisseur, toutes les pages.
- Tests Playwright sur les parcours principaux.
- Comparer les poids réels à la section 4 et la corriger si besoin.

**Terminé quand** : les 523 pages par langue existent et les objectifs de qualité sont tenus.

### Phase 3 : chaîne de traduction
- Créer les agents traducteur et relecteur, le glossaire, les guides de style.
- Écrire `check-i18n` et le blocage de publication.
- Tester le relecteur sur une copie jetable de textes, avec au moins cinq erreurs glissées exprès (contresens, registre, terme, typographie, calque de l'anglais).
- Traduire et relire la vague 1.

**Terminé quand** : la vague 1 est validée et toutes les erreurs volontaires ont été détectées.

### Phase 4 : les autres langues
- Vague 2, puis vague 3, en contrôlant le poids total entre les deux.
- Contrôle visuel des langues de droite à gauche et des écritures non latines.

**Terminé quand** : les 48 langues sont validées et publiées sur le site de test, hors langues bloquées par un arbitrage humain, listées dans `STATUS.md`.

### Phase 5 : mise en ligne

**Lancée à la demande du propriétaire le 2026-12-24.** Toute nouvelle modification du DNS ou de Cloudflare demande son accord.

1. Vérifier que la source des cours n'est pas la fixture.
2. Relever et sauvegarder hors du repo l'état DNS actuel, pour pouvoir revenir en arrière.
3. **Après le feu vert du propriétaire (A5)** : déclarer `kingconv.com` dans GitHub Pages, remplacer l'enregistrement de la racine par ceux de GitHub Pages sans proxy, attendre le certificat, activer HTTPS, puis réactiver le proxy en SSL `Full`.
4. Rediriger `www` vers la racine. `SITE_URL` et `BASE_PATH` passent en production juste avant la bascule, ce qui retire le `noindex`.
5. Poser les règles de cache et la purge après déploiement.
6. Supprimer du DNS les anciens sous-domaines : les 47 langues et `dev`, puis `language` 30 jours après la bascule. Garder `www`, la racine et tout enregistrement qui n'est pas dans cette liste. Cette suppression est validée par le propriétaire.
7. Mettre en place une surveillance externe de la disponibilité et de l'âge de `rates.json`.

**Terminé quand** : tout le site est servi sur `kingconv.com` en HTTPS, les anciens sous-domaines ne répondent plus, et une mise à jour quotidienne est passée sans intervention.

### Phase 6 : la suite, selon les données
Plus de paires, plus de langues, énergie, données, consommation, fuseaux, tailles, historique des cours, mode hors ligne.

## 12. Risques

| Risque | Parade |
|---|---|
| Pages qui s'alourdissent avec le temps | Budget par page bloquant en CI |
| Limite de 1 Go atteinte | Budget en CI, liste de paires choisie |
| Pages jugées trop semblables par Google | Contenu utile par page, lancement par vagues |
| API en panne ou données fausses | Validation, dernier cours valide conservé, alerte |
| Tâche quotidienne arrêtée sans bruit | Surveillance externe de l'âge des cours |
| Traductions médiocres | Relecteur séparé, blocage en CI, vagues |
| Certificat non renouvelé derrière Cloudflare | SSL en `Full`, surveillance |
| GitHub Pages inadapté | `dist/` se déplace vers un autre hébergeur statique |

## 13. Décisions du 24 décembre 2026

| Sujet | Décision |
|---|---|
| Repo | Public, sous licence propriétaire : visible, mais ni copie ni usage commercial |
| Publicité | Aucune. Pas de cookie tiers, donc pas de bandeau de consentement |
| Mise en ligne | Tout le développement reste sur `github.io`. `kingconv.com` vient en dernier, quand tout est terminé |
| Éditeur | Arnaud Jeulin, site personnel |
| Anciens sous-domaines | Supprimés du DNS à la mise en ligne |
| Cours | Nouvelle API JSON sur mataf.io, flux XML en attendant, fixture en développement |
| Légèreté | Critère critique, budgets bloquants en CI |
| Devises | 66, actives uniquement, choisies par audience, plus celles des pays importants |

## 14. Actions réservées au propriétaire

| Action | Quand | Détail |
|---|---|---|
| A1 | Phase 0 | Settings → Pages → Source : « GitHub Actions » |
| A2 | Phase 0 | Settings → Advanced Security : activer Secret scanning et Push protection |
| A3 | Fait | Éditeur : Arnaud Jeulin, site personnel. Ne rien inventer d'autre (adresse, téléphone, société) |
| A4 | Phase 5 | Secret `CLOUDFLARE_API_TOKEN` (droit « Cache Purge » sur la seule zone kingconv.com) et variable `CLOUDFLARE_ZONE_ID`, dans Settings → Secrets and variables → Actions. Jamais dans le chat ni dans un fichier |
| A5 | Phase 5 | Feu vert explicite avant de modifier le DNS : le domaine est en production |
| A6 | Phase 5 | Déclarer `kingconv.com` et l'index des sitemaps dans Search Console |
| A7 | Quand possible | Publier l'API JSON ([contrat](rates-api.md)). Le flux XML suffit pour le lancement |
| A8 | Phase 1, bloquant | Côté mataf.io, laisser GitHub Actions lire le flux XML `/api/conv/app/v1/iphone` : Cloudflare lui oppose une page de vérification (403), donc rien ne se déploie |

## Sources

- [Limites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [Présentation de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [Désactivation des workflows planifiés](https://docs.github.com/en/actions/using-workflows/disabling-and-enabling-a-workflow)
- [Certificats GitHub Pages derrière Cloudflare](https://community.letsencrypt.org/t/fyi-for-github-pages-or-vercel-netlify-with-cloudflare/231054) (témoignages d'utilisateurs, pas une documentation officielle)
