# Plan : remettre kingconv.com en ligne

Rédigé le 24 décembre 2026. Rien n'est encore développé.
À lire aussi : [audit du legacy](legacy-audit.md).

## 1. Ce qu'on construit

Un convertisseur d'unités et de devises, rapide, 100 % statique, dans un maximum de langues.

**Dans la V1**
- mesures : longueur, superficie, volume, masse, température, vitesse, pression, force du vent (Beaufort) ;
- devises : 147 devises en circulation, avec un cours mis à jour chaque jour ;
- 48 langues au lancement complet, publiées par vagues.

**Pas dans la V1** : fuseaux horaires, tailles de vêtements, historique des cours, anciennes devises, énergie, données informatiques, consommation de carburant. L'architecture doit permettre de les ajouter sans rien casser.

**Décisions prises**
- un seul domaine, sans sous-domaine : `https://kingconv.com/{lang}/…` ;
- des URL en anglais dans toutes les langues ;
- aucune correspondance avec les URL de l'ancien site.

## 2. Architecture

```
mataf.io (XML) ──> GitHub Actions, une fois par jour et à chaque push sur main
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
| Style | CSS natif avec variables | Léger, pas de classes répétées sur 15 000 pages |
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
| Pages par devise | 147 |
| Paires de devises (10 principales entre elles) | 90 |
| À propos, mentions légales, confidentialité | 3 |
| **Total** | **310** |

Pour 48 langues : **14 880 pages**, soit environ 220 Mo à 15 Ko par page (hypothèse à mesurer en phase 2).

La CI alerte à 500 Mo et bloque à 700 Mo. Générer toutes les paires possibles (147 × 146 par langue) est exclu : plus d'un million de pages, hors limites, et sans valeur pour les moteurs de recherche. Le convertisseur, lui, accepte n'importe quelle combinaison ; seules les pages dédiées sont limitées. On en ajoutera selon les données de Search Console.

## 5. Devises

### Ce que renvoie l'API

`https://www.mataf.io/api/conv/app/v1/iphone`, vérifié le 24 décembre 2026 : XML en ISO-8859-1, 210 codes, base 1 EUR, environ 6 chiffres significatifs, une date sans heure.

Deux conséquences :
- **pas d'en-tête CORS** : le navigateur ne peut pas appeler l'API directement. On passe par GitHub Actions ;
- **pas de cache côté Cloudflare** : un appel par build évite aussi de charger mataf.io.

### Points à corriger dans les données

| Problème | Codes | Traitement |
|---|---|---|
| Devises en circulation absentes | BYN, MRU, SLE, STN, VES, XCG, ZWG | Non publiées tant que la source ne les fournit pas. Idéalement, à ajouter dans mataf.io |
| Cours douteux | SSP (130 pour 1 USD), BYR (3 010 pour 1 USD), VEF, ZWD | À vérifier contre une autre source. SSP non publié d'ici là, ce qui ramène à 146 devises |
| Devises remplacées par l'euro | ATS, BEF, BGN, DEM, FRF, HRK… | Le cours fourni est arrondi. Après la V1, utiliser les taux officiels fixes |
| Codes non ISO | ADF, AFR, GBX, JEP, TVD… | Ignorés |

On travaille avec une **liste blanche** dans `src/data/currencies.ts` : un code inconnu dans le flux n'apparaît jamais sur le site.

### Pipeline

1. `scripts/fetch-rates.ts` télécharge le XML et le convertit en JSON.
2. Il valide : date récente, toutes les devises de la liste blanche présentes, valeurs positives, écart maximal par rapport à la veille, cohérence de quelques parités fixes (AED et SAR face au dollar, XOF et DKK face à l'euro).
3. Si la validation échoue, on garde le dernier fichier valide, celui en ligne, et le workflow passe en erreur pour qu'on soit prévenu. Le site n'affiche jamais un cours suspect.
4. Les cours sont écrits dans le HTML et publiés dans `/data/rates.json`.
5. La page relit ce JSON au chargement, au cas où le HTML vienne d'un cache plus ancien.

Chaque page affiche la date du cours et précise qu'il est indicatif.

Le workflow planifié tourne une fois par jour, à une minute décalée (GitHub retarde les tâches lancées à l'heure pile). Si le repo est public, GitHub désactive les tâches planifiées après 60 jours sans activité : prévoir une surveillance de l'âge de `rates.json`.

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
| 1 | en, fr, es, de, it, pt |
| 2 | nl, pl, cs, ru, uk, tr, ar, id, vi, ja, zh-hans, zh-hant |
| 3 | af, be, bg, ca, cy, da, el, et, fa, fi, fil, ga, hi, hr, hu, is, lt, lv, mk, ms, mt, nb, ro, sk, sl, sq, sr, sv, sw, th |
| Ensuite | ko, he, bn, ur, ta, te, ka, hy, az, eu, gl, kk, uz… |

Les vagues 1 à 3 font 48 langues et couvrent toutes celles de l'ancien site. Le coréen n'y était pas ; vu son potentiel, il peut passer devant.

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
- `canonical` vers soi-même, `hreflang` réciproques entre langues **publiées**, et `x-default` vers `/`.
- Un sitemap par langue, réunis dans un index. Les `hreflang` restent dans le HTML, pas en double dans le sitemap.
- Du contenu utile sur chaque page : résultat, formule, tableau de valeurs courantes, exemple, liens vers les conversions proches. Sans ça, des milliers de pages quasi identiques risquent d'être ignorées ou pénalisées.
- Données structurées : fil d'Ariane.
- Lancement par vagues : on vérifie l'indexation d'une vague avant la suivante.

## 9. Qualité

| Sujet | Objectif |
|---|---|
| JavaScript par page | moins de 15 Ko compressé |
| LCP sur mobile | moins de 1,5 s |
| Lighthouse | 95 ou plus partout |
| Accessibilité | WCAG 2.2 AA, clavier et lecteur d'écran |
| Sans JavaScript | tableaux et formules restent lisibles |
| Droite à gauche | arabe et persan testés visuellement |

## 10. Hébergement

### GitHub Pages

Déploiement par GitHub Actions (`upload-pages-artifact` puis `deploy-pages`) : rien de généré n'est commité.

Le repo est aujourd'hui privé sur un compte personnel. Pages y est réservé aux comptes payants : il faut **GitHub Pro, ou rendre le repo public**.

À vérifier aussi : les conditions de GitHub Pages encadrent les usages commerciaux. Si le site doit vivre de la publicité, à relire avant. Comme la sortie est un simple dossier `dist/`, on peut changer d'hébergeur sans toucher au code.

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
- Initialiser Bun, Astro, TypeScript, Biome, avec des versions figées. Vérifier qu'`astro check` fonctionne avec la version de TypeScript retenue.
- CI sur chaque PR : lint, types, tests, build.
- Déployer une page vide sur GitHub Pages, sans toucher au domaine.

**Terminé quand** : une PR passe la CI et `main` se déploie tout seul.

### Phase 1 : moteur de conversion et cours
- Définir les unités avec leurs sources, écrire le moteur et ses tests.
- Écrire `fetch-rates` et sa validation, avec un vrai extrait du flux comme jeu de test.
- Vérifier les cours douteux et figer la liste blanche.

**Terminé quand** : chaque unité a une valeur de référence testée, et un flux corrompu est refusé.

### Phase 2 : le site en anglais et en français
- Design (mobile d'abord, clair et sombre), convertisseur, toutes les pages.
- Tests Playwright sur les parcours principaux.
- Mesurer le poids réel des pages et recalculer la section 4.

**Terminé quand** : les 310 pages par langue existent et les objectifs de qualité sont tenus.

### Phase 3 : chaîne de traduction
- Créer les agents traducteur et relecteur, le glossaire, les guides de style.
- Écrire `check-i18n` et le blocage de publication.
- Tester sur la vague 1, avec quelques erreurs glissées exprès pour vérifier que le relecteur les voit.

**Terminé quand** : la vague 1 est validée et les erreurs volontaires ont été détectées.

### Phase 4 : mise en ligne
- Brancher le domaine sur GitHub Pages et attendre le certificat avant de réactiver le proxy.
- Poser les règles de cache et la purge.
- Supprimer les anciens sous-domaines du DNS : ils ne servent plus et répondent aujourd'hui une erreur en HTTP 200. **À valider avant suppression.**
- Déclarer le domaine et les sitemaps dans Search Console.
- Surveiller la disponibilité et l'âge des cours.

**Terminé quand** : la vague 1 est servie sur `kingconv.com` et une mise à jour quotidienne est passée sans intervention.

### Phase 5 : les autres langues
- Vague 2, puis vague 3, en contrôlant budget et indexation entre les deux.
- Contrôle visuel des langues de droite à gauche et des écritures non latines.

**Terminé quand** : les 48 langues sont publiées et validées.

### Phase 6 : la suite, selon les données
Plus de paires, plus de langues, anciennes devises, énergie, données, consommation, fuseaux, tailles, historique des cours, mode hors ligne.

## 12. Risques

| Risque | Parade |
|---|---|
| Limite de 1 Go atteinte | Budget en CI, liste de paires choisie |
| Pages jugées trop semblables par Google | Contenu utile par page, lancement par vagues |
| API en panne ou données fausses | Validation, dernier cours valide conservé, alerte |
| Tâche quotidienne arrêtée sans bruit | Surveillance externe de l'âge des cours |
| Traductions médiocres | Relecteur séparé, blocage en CI, vagues |
| Certificat non renouvelé derrière Cloudflare | SSL en `Full`, surveillance |
| GitHub Pages inadapté | `dist/` se déplace vers un autre hébergeur statique |

## 13. À trancher

1. **Repo public ou GitHub Pro ?** Bloque la phase 0. Recommandation : public, le code ne contient aucun secret et les minutes Actions sont gratuites.
2. **Publicité ou non ?** Joue sur le design, le consentement aux cookies et le choix de l'hébergeur. Recommandation : lancer sans.
3. **Anciens sous-domaines** : d'accord pour supprimer les enregistrements DNS à la mise en ligne ?
4. **mataf.io** : peut-on y ajouter les 7 devises manquantes et corriger les cours douteux à la source ?

## Sources

- [Limites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [Présentation de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [Désactivation des workflows planifiés](https://docs.github.com/en/actions/using-workflows/disabling-and-enabling-a-workflow)
- [Certificats GitHub Pages derrière Cloudflare](https://community.letsencrypt.org/t/fyi-for-github-pages-or-vercel-netlify-with-cloudflare/231054) (témoignages d'utilisateurs, pas une documentation officielle)
