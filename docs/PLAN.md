# Plan : remettre kingconv.com en ligne

Rédigé le 24 décembre 2026. Rien n'est encore développé.
À lire aussi : [audit du legacy](legacy-audit.md).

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
- Codes de langue BCP 47 en minuscules : `fr`, `pt`, `zh-hans`, `zh-hant`.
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
| Paires d'unités | 60 |
| Pages par devise | 66 |
| Paires de devises (191 paires, deux sens) | 382 |
| À propos, mentions légales, confidentialité | 3 |
| **Total** | **521** |

Pour 48 langues : **25 008 pages**, soit environ 300 Mo au maximum avec le budget de 12 Ko par page.

La CI alerte à 400 Mo et bloque à 600 Mo. Générer toutes les paires possibles (66 × 65 par langue) est exclu : près de 206 000 pages, soit environ 2,5 Go, au-delà de la limite. Le convertisseur, lui, accepte n'importe quelle combinaison ; seules les pages dédiées sont limitées. On en ajoutera selon les données de Search Console.

## 5. Devises

### Source

mataf.io, via une **nouvelle API JSON** à créer. Le format attendu est décrit dans [rates-api.md](rates-api.md).

En attendant, le développement utilise une fixture au même format. L'API n'est nécessaire qu'à la phase 4.

Le flux XML actuel (`https://www.mataf.io/api/conv/app/v1/iphone`) reste un plan B. Vérifié le 24 décembre 2026, il mélange 210 codes dont beaucoup d'obsolètes, donne la même date à toutes les devises, et n'a pas BYN, MRU, SLE, STN, VES, XCG ni ZWG. Le SSP y paraît faux (130 pour 1 USD).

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

1. `scripts/fetch-rates.ts` télécharge le JSON (ou lit la fixture en développement).
2. Il valide : date récente pour chaque devise, toutes les devises de la liste blanche présentes, valeurs positives, écart maximal par rapport à la veille, cohérence de quelques parités fixes (AED et SAR face au dollar, XOF et DKK face à l'euro).
3. Si la validation échoue, on garde le dernier fichier valide, celui en ligne, et le workflow passe en erreur pour qu'on soit prévenu. Le site n'affiche jamais un cours suspect.
4. Les cours sont écrits dans le HTML et publiés dans `/data/rates.json`.
5. La page relit ce JSON au chargement, au cas où le HTML vienne d'un cache plus ancien.

Chaque page affiche la date du cours et précise qu'il est indicatif.

Le workflow planifié tourne une fois par jour, à une minute décalée (GitHub retarde les tâches lancées à l'heure pile). Le repo étant public, GitHub désactive les tâches planifiées après 60 jours sans activité : prévoir une surveillance de l'âge de `rates.json`.

## 6. Conversions physiques

- Chaque unité a un facteur vers l'unité SI, avec sa **source** (BIPM, NIST) en commentaire. On ne reprend aucun chiffre du legacy.
- Les facteurs exacts le restent : 1 pouce = 0,0254 m, 1 livre = 0,45359237 kg.
- La température utilise des fonctions affines, Beaufort une table de seuils : c'est une échelle, pas une unité.
- Les unités ambiguës sont nommées sans raccourci : gallon américain ou impérial, tonne métrique ou *short ton*, once ou once liquide.
- L'arrondi se fait à l'affichage uniquement, jamais dans le calcul.
- La saisie accepte virgule et point, et les chiffres arabes, persans et devanagari.
- Tests : valeurs de référence pour chaque unité, et aller-retour A → B → A.

## 7. Langues et traductions

### Langues de lancement

| Vague | Langues |
|---|---|
| 1 | en, fr, es, tr, ru, id |
| 2 | th, sr, pt, hr, vi, uk, ro, bg, el, it, de, ar |
| 3 | hu, pl, ja, zh-hans, zh-hant, nl, cs, af, be, ca, cy, da, et, fa, fi, fil, ga, hi, is, lt, lv, mk, ms, mt, nb, sk, sl, sq, sv, sw |
| Ensuite | ko, he, bn, ur, ta, te, ka, hy, az, eu, gl, kk, uz… |

L'ordre suit l'audience observée sur mataf.net, complétée par quelques grandes langues que ce site ne propose pas forcément. Les vagues 1 à 3 font 48 langues et couvrent toutes celles de l'ancien site. Le coréen n'y était pas ; vu son potentiel, il peut passer devant.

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
- Lancement par vagues : on vérifie l'indexation d'une vague avant la suivante.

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

Le repo sera **public**, ce qui rend Pages gratuit. Les identifiants de déploiement, comme le token Cloudflare, restent dans les secrets GitHub.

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

## 11. Étapes

Chaque phase se termine par un résultat vérifiable. On ne passe pas à la suivante avant.

### Phase 0 : fondations
- Activer la détection de secrets et la *push protection* de GitHub, ajouter un scan de secrets en CI.
- Initialiser Bun, Astro, TypeScript, Biome, avec des versions figées. Vérifier qu'`astro check` fonctionne avec la version de TypeScript retenue.
- CI sur chaque PR : lint, types, tests, build.
- Déployer une page vide sur GitHub Pages, sans toucher au domaine.

**Terminé quand** : une PR passe la CI et `main` se déploie tout seul.

### Phase 1 : moteur de conversion et cours
- Définir les unités avec leurs sources, écrire le moteur et ses tests.
- Créer la fixture, écrire `fetch-rates` et sa validation.
- Créer la liste blanche des devises et la liste des paires.

**Terminé quand** : chaque unité a une valeur de référence testée, et une réponse corrompue est refusée.

### Phase 2 : le site en anglais et en français
- Design (mobile d'abord, clair et sombre), convertisseur, toutes les pages.
- Tests Playwright sur les parcours principaux.
- Mettre en place le contrôle du poids en CI dès la première page, puis vérifier la section 4 avec les poids réels.

**Terminé quand** : les 521 pages par langue existent et les objectifs de qualité sont tenus.

### Phase 3 : chaîne de traduction
- Créer les agents traducteur et relecteur, le glossaire, les guides de style.
- Écrire `check-i18n` et le blocage de publication.
- Tester sur la vague 1, avec quelques erreurs glissées exprès pour vérifier que le relecteur les voit.

**Terminé quand** : la vague 1 est validée et les erreurs volontaires ont été détectées.

### Phase 4 : mise en ligne
- Brancher le domaine sur GitHub Pages et attendre le certificat avant de réactiver le proxy.
- Poser les règles de cache et la purge.
- Remplacer la fixture par l'API JSON de mataf.io.
- Supprimer du DNS les anciens sous-domaines (les 47 langues, `language` et `dev`), en gardant `www`. Ils répondent aujourd'hui une erreur en HTTP 200.
- Déclarer le domaine et les sitemaps dans Search Console.
- Surveiller la disponibilité et l'âge des cours.

**Terminé quand** : la vague 1 est servie sur `kingconv.com` et une mise à jour quotidienne est passée sans intervention.

### Phase 5 : les autres langues
- Vague 2, puis vague 3, en contrôlant budget et indexation entre les deux.
- Contrôle visuel des langues de droite à gauche et des écritures non latines.

**Terminé quand** : les 48 langues sont publiées et validées.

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
| Anciens sous-domaines | Supprimés du DNS à la mise en ligne |
| Cours | Nouvelle API JSON sur mataf.io, fixture en développement |
| Devises | 66, actives uniquement, choisies par audience, plus celles des pays importants |

## Sources

- [Limites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [Présentation de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [Désactivation des workflows planifiés](https://docs.github.com/en/actions/using-workflows/disabling-and-enabling-a-workflow)
- [Certificats GitHub Pages derrière Cloudflare](https://community.letsencrypt.org/t/fyi-for-github-pages-or-vercel-netlify-with-cloudflare/231054) (témoignages d'utilisateurs, pas une documentation officielle)
