# Avancement

Mis à jour dans chaque PR. Une nouvelle session commence par ce fichier : elle reprend à la première case non cochée.

## Phases

- [x] Préparation : licence, règles, audit, plan
- [x] Phase 0 : fondations
- [ ] Phase 1 : moteur de conversion et cours
- [ ] Phase 2 : le site en anglais et en français
- [ ] Phase 3 : chaîne de traduction et vague 1
- [ ] Phase 4 : vagues 2 et 3
- [ ] Phase 5 : mise en ligne sur `kingconv.com` (seulement sur demande du propriétaire)

## Actions réservées au propriétaire

Détail dans la [section 14 du plan](PLAN.md#14-actions-réservées-au-propriétaire).

- [x] A1. Activer GitHub Pages, source « GitHub Actions » (phase 0)
- [x] A2. Activer Secret scanning et Push protection (phase 0)
- [x] A3. Mentions légales : Arnaud Jeulin, site personnel
- [ ] A4. Créer le secret et la variable Cloudflare dans GitHub (phase 5)
- [ ] A5. Donner le feu vert à la bascule du domaine (phase 5)
- [ ] A6. Déclarer le site dans Search Console (phase 5)
- [ ] A7. Publier l'API JSON sur mataf.io (non bloquant)
- [ ] A8. **Bloquant** : laisser GitHub Actions lire `https://www.mataf.io/api/conv/app/v1/iphone` (côté Cloudflare de mataf.io, une règle WAF « Skip » pour ce seul chemin), puis relancer le workflow Deploy

## Points ouverts

Noter ici ce qui bloque, les textes à arbitrer et les écarts avec le plan.

- **Déploiement bloqué, action A8** : le flux XML s'ouvre normalement ailleurs, mais mataf.io répond 403 aux machines de GitHub Actions. C'est la page de vérification de Cloudflare (« Just a moment… »), qu'un script ne peut pas passer. Sans cours valide, rien n'est déployé : c'est le comportement voulu. Le site de test montre donc encore la page de la phase 0, et le critère de la phase 1 (cours réels publiés par la tâche planifiée) n'est pas vérifié. Les cases des phases 1 à 4 restent décochées tant que ce n'est pas réglé, même quand leur code est mergé.
- Force du vent, dans toutes les langues : les tables officielles des services météo ne sont pas accessibles depuis l'environnement de développement. Les noms ont été relus, mais pas comparés à ces tables. Doutes connus : indonésien (6), turc (10), thaï, serbe (5 à 11), ukrainien (7, 8 et 11), roumain (3 à 6), bulgare (8 à 11), grec (11), italien (11), arabe (8 à 11), japonais, biélorusse (7, 8 et 11), afrikaans (0, 1 et 11), gallois (8), irlandais (2, 4, 5 et 6), persan (1, 7 et 12), hindi (2 à 4), filipino, lituanien (3, 7, 8 et 11), macédonien, malais, slovaque (2, 3 et 6), slovène (1), albanais, swahili (5 à 9) et maltais. Pour le swahili, l'albanais et le maltais, aucune échelle publiée n'a été trouvée : les noms ont été composés par le traducteur. Le suédois reprend l'ancienne échelle de SMHI, qui emploie aujourd'hui des termes plus larges.
- Allemand : la page légale s'appelle « Rechtliche Hinweise » et non « Impressum », car elle ne donne pas d'adresse postale. Savoir si le droit allemand en exige une pour ce site est une question pour le propriétaire.
- Ukrainien : « сол » ou « соль » pour le sol péruvien, « Ранкіна » ou « Ренкіна », à faire trancher par un natif si l'occasion se présente.
- Gallois, maltais, irlandais, swahili : une lecture par un natif reste souhaitable, un agent relecteur y est moins fiable. À vérifier d'abord : en maltais, le nom du BIPM et ceux des devises AFN, SAR, ILS, UGX, AZN et UAH ; en swahili, « noti » pour le nœud.
- Albanais : « kuartë », « filxhanë » et les noms des devises RON et UAH, à faire confirmer par un natif si l'occasion se présente.
- Aucune langue n'est bloquée par un arbitrage humain.
- Bulgare : les terrains s'y mesurent souvent en décares (1 000 m²), une unité que le site n'a pas.
- TypeScript est figé en 6.0.3 : `@astrojs/check` 0.9.12 n'accepte pas encore la version 7.
- Beaufort : les sites de l'OMM et des services météo sont inaccessibles depuis l'environnement de développement. Les seuils en m/s et en nœuds viennent de la table 1100 de l'OMM, ceux en km/h et mph ont été recoupés entre eux et avec une librairie tierce. Une relecture face à la source officielle reste souhaitable.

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
