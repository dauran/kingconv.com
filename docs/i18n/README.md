# Traduire KingConv

La langue source est l'anglais (`src/i18n/en/messages.json`). Chaque texte a une note de contexte et une longueur maximale dans `src/i18n/notes.json`.

Un texte marqué `"optional": true` dans `notes.json` n'est pas obligatoire : une langue peut être publiée sans lui, et la page se passe de l'élément concerné. C'est le cas de la voix de la mascotte et des blocs ajoutés avec elle. Une fois traduit, il est relu comme les autres.

## Fichiers d'une langue

| Fichier | Contenu |
|---|---|
| `src/i18n/{lang}/messages.json` | Les textes, dans l'ordre de la source |
| `src/i18n/{lang}/style.md` | Registre, typographie et glossaire de la langue, rédigés par le traducteur |
| `src/i18n/{lang}/review.json` | Verdicts du relecteur, avec l'empreinte de la source et de la traduction. Jamais modifié à la main |

Les noms de devises et la plupart des noms d'unités viennent de CLDR. Pour en corriger un, ajouter une clé `unit.{id}`, `symbol.{id}` ou `currency.{CODE}` dans `messages.json`.

## Étapes

1. **Traduire**, avec l'agent `translator` ([consignes](../../.claude/agents/translator.md)).
2. **Relire**, avec l'agent `translation-reviewer` ([consignes](../../.claude/agents/translation-reviewer.md)). C'est toujours un autre agent, avec un contexte vierge.
3. Le traducteur corrige, le relecteur relit ce qui a changé. Après trois allers-retours, une personne tranche : le texte est noté dans `docs/STATUS.md`.
4. Quand `bun run check:i18n {lang}` passe, mettre `published: true` dans `src/data/locales.ts`.

Modifier un texte, sa source ou les noms CLDR annule la validation : la CI bloque jusqu'à la relecture suivante. Personne ne valide son propre texte : une proposition du relecteur n'est appliquée que si le traducteur, après l'avoir relue, la reprend à son compte.

## Règles communes

Le [guide de style](style-guide.md), en anglais, est lu par les deux agents.
