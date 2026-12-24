# Audit du site legacy

État constaté le 24 décembre 2026 dans le repo `kingconv-legacy` et sur les domaines en ligne.
Ce fichier existe pour qu'on n'ait plus besoin de rouvrir le legacy (1,3 Go, 14 743 fichiers) à chaque question.

## En bref

| Sujet | Constat | Conséquence |
|---|---|---|
| Stack | PHP sans framework, MySQL, un WordPress et des librairies d'époque (jpgraph, amcharts, SWF) | Aucun code à reprendre |
| Site en ligne | Les sous-domaines testés répondent **HTTP 200** avec `Erreur : SQLSTATE[HY000] [2002]` | Pour un moteur de recherche, ce sont des pages valides mais vides. À couper vite |
| Base de données | Aucun dump SQL dans le repo | Facteurs de conversion, tailles et fuseaux sont à reconstruire depuis des sources de référence |
| Formules | Seules les formules de température sont dans le code | Utiles comme jeu de comparaison, pas plus |
| Traductions | 987 clés dans la plupart des langues, dont beaucoup sur le forex, hors sujet ici | **Ne pas réutiliser**, voir plus bas |
| Textes devises | Une cinquantaine de fiches, presque toutes en français, datées (« billets », « pièces ») | Matière première possible, à vérifier et réécrire |
| `ads.txt` | Un éditeur AdSense est déclaré | Rien à reprendre : pas de publicité sur le nouveau site |

## Pourquoi on jette les traductions

C'est de la traduction automatique mot à mot, jamais relue. Exemples relevés :

- chinois : « masse » est traduit par `地下`, qui veut dire « souterrain » ;
- arabe : « slip » est traduit par `زلة`, c'est-à-dire « un faux pas » ;
- anglais : « Conversion of the masses », « Conversion rates » pour les vitesses ;
- allemand : « superficie » devient `Bereich`, qui veut dire « domaine ».

## Fonctionnalités de l'ancien site

| Fonction | Reprise |
|---|---|
| Devises : accueil, page par devise, page par paire | Oui, V1 |
| Distance, superficie, volume, masse, température, vitesse, pression | Oui, V1 |
| Force du vent (Beaufort) | Oui, V1 |
| Anciennes devises (franc, mark…) | Non, devises en circulation uniquement |
| Fuseaux horaires (monde, pays, ville) | Hors périmètre, à rediscuter |
| Tailles de vêtements et chaussures | Hors périmètre, à rediscuter. `tailles chaussures.xlsx` contient une table exploitable |
| Fiches pays, actualités, widgets, audio/vidéo, « Liliane », « Rinehart », « dodo » | Non |

## URL et sous-domaines

L'ancien site utilisait un sous-domaine par langue (47, par exemple `convertisseur.kingconv.com`) et des URL traduites dans sept langues.
**Décision : aucune correspondance ni redirection vers le nouveau site.** Rien n'est donc repris de ce côté.

Il reste 50 CNAME proxifiés dans la zone Cloudflare, tous pointés sur `kingconv.com`. Leur sort est traité dans la phase de mise en ligne du [plan](PLAN.md).
