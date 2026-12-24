# Contrat de l'API des cours

Ce que kingconv attend de mataf.io. L'API n'existe pas encore. En attendant, le flux XML actuel est converti vers ce format, et le développement lit une fixture.

## Requête

`GET https://www.mataf.io/api/…` (chemin à définir), sans authentification.

## Réponse

```json
{
  "base": "EUR",
  "updatedAt": "2026-12-24T08:00:00Z",
  "rates": {
    "EUR": { "rate": 1, "updatedAt": "2026-12-24T08:00:00Z" },
    "USD": { "rate": 1.06869, "updatedAt": "2026-12-24T08:00:00Z" },
    "JPY": { "rate": 172.995, "updatedAt": "2026-12-24T08:00:00Z" }
  }
}
```

| Champ | Règle |
|---|---|
| `base` | Toujours `EUR` |
| `updatedAt` (racine) | Génération de la réponse, ISO 8601 en UTC |
| `rates` | Clé : code ISO 4217 **en vigueur**. Pas de code historique ni maison |
| `rate` | Nombre d'unités pour 1 EUR, strictement positif, avec toute la précision disponible |
| `updatedAt` (devise) | Date réelle du cours. C'est ce qui permet de repérer une devise figée, impossible avec le XML actuel |

## En-têtes

- `Content-Type: application/json; charset=utf-8`
- `Cache-Control: public, max-age=900`
- CORS : **pas nécessaire pour kingconv**. Les cours sont lus au build, puis servis depuis notre domaine. Le site continue ainsi de fonctionner si mataf.io est indisponible.

## En cas d'erreur

Un code HTTP 4xx ou 5xx, jamais un 200 avec une réponse vide ou partielle. Une devise sans cours fiable est absente de `rates`, pas à zéro.
