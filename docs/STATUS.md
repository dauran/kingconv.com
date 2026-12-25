# Avancement

Mis à jour dans chaque PR. Une nouvelle session commence par ce fichier : elle reprend à la première case non cochée.

## Phases

- [x] Préparation : licence, règles, audit, plan
- [x] Phase 0 : fondations
- [x] Phase 1 : moteur de conversion et cours
- [x] Phase 2 : le site en anglais et en français
- [x] Phase 3 : chaîne de traduction et vague 1
- [x] Phase 4 : vagues 2 et 3
- [ ] Phase 5 : mise en ligne sur `kingconv.com` (seulement sur demande du propriétaire)

## Actions réservées au propriétaire

Détail dans la [section 14 du plan](PLAN.md#14-actions-réservées-au-propriétaire).

- [x] A1. Activer GitHub Pages, source « GitHub Actions » (phase 0)
- [x] A2. Activer Secret scanning et Push protection (phase 0)
- [x] A3. Mentions légales : Arnaud Jeulin, site personnel
- [x] A4. Créer le secret et la variable Cloudflare dans GitHub (phase 5)
- [x] A5. Donner le feu vert à la bascule du domaine (phase 5)
- [ ] A6. Déclarer le site dans Search Console (phase 5)
- [ ] A7. Publier l'API JSON sur mataf.io (non bloquant)
- [x] A8. Laisser GitHub Actions lire `https://www.mataf.io/api/conv/app/v1/iphone` (phase 1)

## Phase 5, étape par étape

Demandée par le propriétaire le 2026-12-24. Le DNS d'avant la bascule est sauvegardé hors du repo.

- [x] Source des cours : le flux de production, pas la fixture
- [x] Sauvegarde du DNS
- [x] Construire le site pour `https://kingconv.com`, purger Cloudflare après chaque déploiement, citer Cloudflare dans les mentions légales et la page de confidentialité
- [x] Domaine déclaré dans GitHub Pages
- [x] Feu vert (A5), puis DNS vers GitHub Pages sans proxy, et aussitôt après le premier déploiement en adresse de production
- [x] Certificat émis, HTTPS imposé
- [x] Cloudflare : SSL `Full`, options qui ajoutent un script coupées, proxy réactivé, `www` et `language` redirigés, règles de cache
- [x] Anciens sous-domaines supprimés, sauf `language`
- [ ] Surveillance externe de la disponibilité et de l'âge de `rates.json`
- [x] Une mise à jour quotidienne passée sans intervention
- [ ] `language` supprimé le 2027-01-23 : l'enregistrement DNS et la règle de redirection

## Points ouverts

Noter ici ce qui bloque, les textes à arbitrer et les écarts avec le plan.

- Si le 403 de mataf.io revient (« Just a moment… » dans le log), c'est la protection anti-robots de son Cloudflare. Le site est alors déployé avec les derniers cours valides et leur vraie date, puis le workflow finit en erreur.
- Force du vent, dans toutes les langues : les tables officielles des services météo ne sont pas accessibles depuis l'environnement de développement. Les noms ont été relus, mais pas comparés à ces tables. Doutes connus : indonésien (6), turc (10), thaï, serbe (5 à 11), ukrainien (7, 8 et 11), roumain (3 à 6), bulgare (8 à 11), grec (11), italien (11), arabe (8 à 11), japonais, biélorusse (7, 8 et 11), afrikaans (0, 1 et 11), gallois (8), irlandais (2, 4, 5 et 6), persan (1, 7 et 12), hindi (2 à 4), filipino, lituanien (3, 7, 8 et 11), macédonien, malais, slovaque (2, 3 et 6), slovène (1), albanais, swahili (5 à 9) et maltais. Pour le swahili, l'albanais et le maltais, aucune échelle publiée n'a été trouvée : les noms ont été composés par le traducteur. Le suédois reprend l'ancienne échelle de SMHI, qui emploie aujourd'hui des termes plus larges.
- Allemand : la page légale s'appelle « Rechtliche Hinweise » et non « Impressum », car elle ne donne pas d'adresse postale. Savoir si le droit allemand en exige une pour ce site est une question pour le propriétaire.
- Ukrainien : « сол » ou « соль » pour le sol péruvien, « Ранкіна » ou « Ренкіна », à faire trancher par un natif si l'occasion se présente.
- Gallois, maltais, irlandais, swahili : une lecture par un natif reste souhaitable, un agent relecteur y est moins fiable. À vérifier d'abord : en maltais, le nom du BIPM et ceux des devises AFN, SAR, ILS, UGX, AZN et UAH ; en swahili, « noti » pour le nœud.
- Albanais : « kuartë », « filxhanë » et les noms des devises RON et UAH, à faire confirmer par un natif si l'occasion se présente.
- Aucune langue n'est bloquée par un arbitrage humain.
- Bulgare : les terrains s'y mesurent souvent en décares (1 000 m²), une unité que le site n'a pas.
- TypeScript est figé en 6.0.3 : `@astrojs/check` 0.9.12 n'accepte pas encore la version 7.
- Beaufort : les sites de l'OMM et des services météo sont inaccessibles depuis l'environnement de développement. Les seuils en m/s et en nœuds viennent de la table 1100 de l'OMM, ceux en km/h et mph ont été recoupés entre eux et avec une librairie tierce. Une relecture face à la source officielle reste souhaitable.
- Mascotte : ses 29 textes sont écrits et relus dans les 48 langues. À faire confirmer par un natif si l'occasion se présente : maltais (« bananiet imqaxxra », « x’naqbad nagħmel »), swahili (« nanyanyua » pour soulever un poids), albanais (« Me ca banane », « E shumta »).
- Mascotte et monarchie : en Thaïlande, le sujet est protégé par la loi. Les textes thaïs ne parlent ni de roi, ni de royaume, ni de couronne. Choix du propriétaire : sur les pages thaïes, la force du vent montre le gorille normal, pas celui dont la couronne s'envole. Même question, plus légère et encore ouverte, en malais, en arabe et en persan, où le texte parle de la couronne envolée.
- JavaScript : 4 985 octets compressés pour un maximum de 5 000, bouton clair / sombre, allure et zéro absolu compris. Toute nouvelle fonction du convertisseur doit d'abord faire de la place.
- Bouton clair / sombre : les noms des deux modes n'ont pas été comparés à ceux des téléphones et des logiciels. À faire confirmer par un natif si l'occasion se présente : maltais, irlandais, swahili, albanais, islandais, afrikaans.
- Allure en min/km : noms et symboles relus, mais pas comparés à des sites de course. À faire confirmer par un natif si l'occasion se présente : gallois (« mun/km » ou « min/km »), hongrois (« perc/km » ou « min/km »), maltais, albanais, swahili.
- Zéro absolu : le terme de physique n'a pas été comparé à un dictionnaire. À faire confirmer par un natif si l'occasion se présente : swahili (« sifuri halisi »), irlandais, maltais, biélorusse, macédonien.
- La taille de la banane de référence (USDA FoodData Central, FDC ID 173944) a été lue dans des copies de la fiche. À comparer un jour avec la fiche officielle.

## Journal

| Date | Fait |
|---|---|
| 2026-12-24 | Préparation terminée |
| 2026-12-24 | Phase 0 : outils, budget de poids, CI et déploiement automatique |
| 2026-12-24 | Phase 0 vérifiée : `main` se déploie seul sur `https://dauran.github.io/kingconv.com/` |
| 2026-12-24 | Phase 1 : unités, moteur, cours validés et tâche quotidienne |
| 2026-12-24 | Phase 2 : convertisseur, 521 pages par langue, anglais et français relus, tests navigateur |
| 2026-12-24 | Phase 3 : test du relecteur, sept erreurs volontaires détectées sur sept |
| 2026-12-24 | Phase 3 : vague 1 traduite, relue et validée (en, fr, es, tr, ru, id) |
| 2026-12-24 | Phase 4 : vague 2 traduite, relue et validée (th, sr, pt, hr, vi, uk, ro, bg, el, it, de, ar). Affichage de droite à gauche corrigé et testé. 18 langues, 9 380 pages, 45,5 Mo : environ 121 Mo attendus pour 48 langues |
| 2026-12-24 | Phase 4 : début de la vague 3, dix langues validées (hu, pl, ja, zh-hans, zh-hant, nl, cs, af, be, ca). 28 langues, 14 590 pages, 70,5 Mo |
| 2026-12-24 | Phase 4 : neuf langues de plus (da, cy, fa, et, fi, fil, hi, is, ga). 37 langues, 19 279 pages, 93,9 Mo |
| 2026-12-24 | Phase 4 : onze dernières langues validées (lt, lv, mk, ms, mt, nb, sk, sl, sq, sv, sw). Les 48 langues sont prêtes : 25 010 pages, 122,3 Mo. Leur publication sur le site de test attend l'action A8 |
| 2026-12-24 | A8 réglée, premier déploiement complet : 48 langues, 25 010 pages et 66 cours réels sur `https://dauran.github.io/kingconv.com/`, identiques au flux de mataf.io. Phases 2, 3 et 4 vérifiées en ligne |
| 2026-12-24 | Phase 5 préparée : adresse de production, purge du cache, textes sur Cloudflare relus dans les 48 langues |
| 2026-12-24 | Mise en ligne : `https://kingconv.com` servi par GitHub Pages derrière Cloudflare, en HTTPS et ouvert aux moteurs. 192 pages vérifiées sur 48 langues, Lighthouse en ligne : performance 99 à 100, accessibilité, bonnes pratiques et SEO 100. 48 anciens sous-domaines supprimés |
| 2026-12-24 | Refonte du design : mascotte, couleurs de l'ancien site, convertisseur dans les deux sens, toutes les unités sur les pages de catégorie, règle graduée, frais bancaires, favicon. Textes français et anglais relus. 150,8 Mo, 5,8 Ko par page en moyenne. En ligne |
| 2026-12-24 | La mascotte parle dans les 48 langues : blagues adaptées à chaque langue, relues par un autre agent, 46 langues ajoutées. 170,5 Mo, 6,6 Ko par page en moyenne |
| 2026-12-24 | Bouton clair / sombre dans le pied de page, relu dans les 48 langues. Le choix reste dans le navigateur (`localStorage`), la page de confidentialité le dit. Listes de devises inutiles retirées du JavaScript. 173,3 Mo, 6,7 Ko par page en moyenne |
| 2026-12-24 | Pages thaïes : le gorille normal remplace celui dont la couronne s'envole |
| 2026-12-24 | Allure des coureurs (min/km) dans le convertisseur de vitesse, avec ses pages km/h ↔ min/km, affichée et saisie en minutes et secondes. Bouton 5 sur toutes les vitesses. 523 pages par langue, 25 106 en tout, 172,9 Mo. Noms relus dans les 48 langues |
| 2026-12-24 | Revue de tous les convertisseurs. La valeur saisie et les boutons suivent le format de leur unité (allure, Beaufort, kelvins, mmHg…), les montants ont les décimales de leur devise (`106,87 USD`, le cours complet restant affiché pour 1), 32 °F donne 0 °C et non `5,68 × 10⁻¹⁴`. 177 Mo, 6,8 Ko par page en moyenne |
| 2026-12-25 | Phase 1 terminée : premier passage réussi de la tâche quotidienne, sans intervention, à 5 h 28 UTC. Les 66 cours en ligne portent la date du jour et sont identiques au flux de mataf.io |
| 2026-12-25 | Une température sous le zéro absolu n'est plus convertie : un message le dit, avec la limite dans l'unité saisie (−273,15 °C, −459,67 °F, 0 K). Écrit et relu dans les 48 langues |
