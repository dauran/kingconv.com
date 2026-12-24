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
- [ ] A8. **Bloquant** : laisser GitHub Actions lire `https://www.mataf.io/api/conv/app/v1/iphone` (règle d'exception côté mataf.io), puis relancer le workflow Deploy

## Points ouverts

Noter ici ce qui bloque, les textes à arbitrer et les écarts avec le plan.

- **Déploiement bloqué, action A8** : mataf.io répond 403 aux machines de GitHub Actions, alors que le flux XML s'ouvre normalement ailleurs. Sans cours valide, rien n'est déployé : c'est le comportement voulu. Le site de test montre donc encore la page de la phase 0, et le critère de la phase 1 (cours réels publiés par la tâche planifiée) n'est pas vérifié. Les cases des phases 1 à 4 restent décochées tant que ce n'est pas réglé, même quand leur code est mergé.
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
