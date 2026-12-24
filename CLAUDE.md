# CLAUDE.md

kingconv.com : convertisseur d'unités et de devises, site statique multilingue, hébergé sur GitHub Pages derrière Cloudflare.

**Commence par `docs/STATUS.md`** (où on en est), puis `docs/PLAN.md` (quoi faire, section 0 pour la méthode). Mets à jour `STATUS.md` dans chaque PR, et ce fichier dès qu'une commande ou un dossier existe vraiment.

## Stack

Bun (runtime, paquets, tests), Astro en sortie statique, TypeScript strict, CSS natif, Biome, Playwright.
Pas de framework JS côté client, pas de npm, yarn ou pnpm. Demande avant d'ajouter une dépendance de production.
TypeScript reste en 6.x : `astro check` ne supporte pas encore la 7.

## Commandes

| Commande | Effet |
|---|---|
| `bun install --frozen-lockfile` | Installe les dépendances, versions figées |
| `bun run rates` | Récupère et valide les cours, à lancer avant `dev` et `build`. `RATES_SOURCE` : `fixture` (défaut), `xml` ou `json` |
| `bun run dev` | Serveur de développement |
| `bun run build` | Génère le site dans `dist/` |
| `bun run preview` | Sert `dist/` |
| `bun run lint` / `bun run format` | Biome : vérifie / corrige |
| `bun run typecheck` | `astro check` |
| `bun run test` | Tests unitaires |
| `bun run serve` | Sert `dist/` comme GitHub Pages (port 4400), avec le sous-dossier `BASE_PATH` |
| `bun run test:e2e` | Tests Playwright sur `dist/`, à construire avant avec les mêmes `SITE_URL` et `BASE_PATH` |
| `bun run check:i18n [langue]` | Contrôle les textes et leur relecture |
| `bun run check:budget` | Contrôle le poids de `dist/` |

En production : `SITE_URL=https://kingconv.com` et `BASE_PATH=/`. `SITE_URL` et `BASE_PATH` donnent l'adresse et le sous-dossier du site, au build comme pour `check:budget`.

Dossiers : `src/` (site et logique partagée ; `src/assets/king.svg` contient tous les dessins de la mascotte), `scripts/` (outils de build et de contrôle), `tests/` (unitaires), `e2e/` (navigateur), `docs/i18n/` (traduire une langue), `.claude/agents/` (traducteur et relecteur), `.github/workflows/` (`ci.yml` sur les PR, `deploy.yml` sur `main`).

## Priorité : des pages légères

**C'est un point critique du projet.** Avant d'ajouter quoi que ce soit à une page, demande-toi si l'utilisateur en a besoin, et mesure l'effet sur le poids.

- HTML : 12 Ko maximum par page, non compressé.
- Première visite, tout compris : 25 Ko compressés maximum.
- JavaScript : 5 Ko compressés maximum. La page reste lisible sans lui.
- CSS : 4 Ko compressés maximum, une seule feuille partagée.
- Polices système uniquement. Pas d'image matricielle, pas de librairie d'icônes, pas de drapeaux.
- Rien de répété sur chaque page si ça peut être partagé ou chargé à la demande.
- La CI bloque tout dépassement. On allège la page, on ne relève pas le seuil sans accord.

## Règles

### URL
- Un seul domaine, sans sous-domaine : `/{lang}/…`.
- Segments **en anglais dans toutes les langues**, jamais traduits : `/fr/length/km-mi/`, `/fr/currency/EUR-USD/`.
- Slash final, codes ISO des devises en majuscules, tout le reste en minuscules.
- Une URL publiée ne change plus.
- Aucune redirection ni correspondance avec l'ancien site. Seule exception, temporaire : `language.kingconv.com`, voir `docs/PLAN.md`, section 10.

### Hébergement
- GitHub Pages, derrière Cloudflare, sur `https://kingconv.com`. La bascule (phase 5) est en cours : l'état exact est dans `docs/STATUS.md`.
- Ne modifie ni le DNS ni Cloudflare sans l'accord du propriétaire dans la session.
- Chaque déploiement vide le cache Cloudflare. Aucune option Cloudflare qui ajoute un script ou un cookie aux pages (Web Analytics, Rocket Loader, Bot Fight Mode…).

### Conversions
- Chaque facteur cite sa source (BIPM, NIST) et a un test avec une valeur de référence.
- On arrondit à l'affichage, jamais dans le calcul.
- Gallon, tonne, once : toujours préciser la variante.

### Cours des devises
- Source : une API JSON de mataf.io, à venir (contrat dans `docs/rates-api.md`). En attendant, le flux XML en production et une fixture en développement. Jamais de fixture en production.
- Récupérés au build, jamais appelés depuis le navigateur.
- 66 devises en circulation, choisies par audience et importance du pays : seule la liste blanche est publiée. Aucune devise historique.
- Validation en échec : on garde le dernier cours valide avec sa vraie date, on déploie, puis le workflow finit en erreur. On ne publie jamais un cours suspect. Seuils dans `docs/PLAN.md`, section 5.

### Traductions
- Aucun texte visible en dur dans un composant.
- Noms de devises et d'unités : CLDR d'abord. Nombres et dates : `Intl`.
- Pas de nom d'unité injecté au milieu d'une phrase : ça casse dans les langues à déclinaisons.
- Toute traduction est relue par **un agent différent du traducteur**, avec un contexte vierge, qui juge le style autant que le sens.
- Modifier un texte annule sa validation. Une langue non entièrement validée n'est pas publiée.
- Les textes `optional` de `notes.json` (voix de la mascotte et ses blocs) peuvent manquer : la page s'affiche sans eux. Traduits, ils sont relus comme les autres.
- Ne jamais marquer soi-même un texte comme relu pour débloquer la CI.

### Taille du site
- Limite GitHub Pages : 1 Go. Chaque page est multipliée par le nombre de langues : chiffre l'impact avant d'ajouter un type de page.

## Legacy

Le repo `kingconv-legacy` sert de référence fonctionnelle uniquement. Tout ce qui est utile est résumé dans `docs/legacy-audit.md`.
Ne copie ni code, ni traduction, ni facteur de conversion.

## Repo public

- Aucune clé, aucun token, aucun mot de passe, même en exemple. Les secrets vont dans GitHub Actions Secrets, jamais dans un fichier.
- Relis `git diff --staged` avant chaque commit.
- Pas de chiffres d'audience ni d'export Search Console.
- Licence propriétaire (`LICENSE`). Ne copie pas de code tiers sans vérifier que sa licence le permet.

## Vie privée

Pas de publicité, pas de cookie tiers, pas de script tiers sans accord.

## Git

- Commits atomiques : un sujet par commit, et le projet reste fonctionnel à chaque commit.
- Ne merge une PR que si la CI est verte et que le propriétaire l'a autorisé dans la session.
- Auteur unique : le propriétaire du projet. Jamais de co-auteur, ni de mention d'un assistant IA dans les commits et les PR.
- Conventional Commits en anglais : `feat:`, `fix:`, `docs:`, `chore:`, `i18n(fr):`.
- Jamais d'adresse de serveur ni de contenu de `dist/` dans le repo.
- La documentation est en français, le code et ses commentaires en anglais.
