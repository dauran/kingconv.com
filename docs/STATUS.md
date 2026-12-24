# Avancement

Mis à jour dans chaque PR. Une nouvelle session commence par ce fichier : elle reprend à la première case non cochée.

## Phases

- [x] Préparation : licence, règles, audit, plan
- [ ] Phase 0 : fondations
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

## Points ouverts

Noter ici ce qui bloque, les textes à arbitrer et les écarts avec le plan.

- TypeScript est figé en 6.0.3 : `@astrojs/check` 0.9.12 n'accepte pas encore la version 7.

## Journal

| Date | Fait |
|---|---|
| 2026-12-24 | Préparation terminée |
| 2026-12-24 | Phase 0 : outils, budget de poids, CI et déploiement automatique |
