# Style guide for every language

## What we write

KingConv is a plain, precise tool. People arrive from a search engine, need one number, and leave.

- Write what a native speaker would write, not what the English says word for word. Change the order, split or merge sentences if it reads better. Keep every fact and every figure.
- Simple, everyday words. No marketing, no exclamation marks.
- One register for the whole language, chosen for a general-public website in that language, and written down in `style.md`. Labels and headings avoid addressing the reader when they can.
- Titles and descriptions use the words people really type in a search engine in that language ("convertisseur km en miles", not "outil de conversion").
- Respect the maximum length of each text. It counts characters as they are seen.

## Names and grammar

- `{a}` and `{b}` are symbols or codes (km, USD). They can go anywhere in a sentence.
- `{from}`, `{to}` and `{name}` are names in the nominative that never change. Keep them apart from the sentence, after a colon for example: never in a position that needs another case, an article or an agreement.
- `{equation}` looks like "1 km = 0.6213712 mi". `{arrow}` is an arrow. `{date}` is a full date.
- Keep every variable exactly as written, with its braces.
- Unit names in `unit.*` follow the form of the other names of the language, shown by `bun scripts/review.ts names {lang}`: same number (usually plural), same case, same capitals.
- Always say which gallon, pint, ounce or ton it is.

## Mistakes already seen

- CLDR can be wrong, not only unnatural. It names another land measure for the acre in Croatian and in Vietnamese, US tons for the stone in Serbian, and West Africa for the Central African franc in Thai. Compare the acre, the stone, the tons, XOF and XAF with the English one by one.
- A symbol that repeats the name gives “feet (feet)”. Prefer the Latin symbol then, for every unit of the language rather than for a few.
- The kelvin is not a degree.
- Right to left (Arabic, Persian): write every unit symbol in the script of the language, or “1 km = 0.62 mi” is drawn in the wrong order. `fx.description` starts with the invisible mark `\u200e` for the same reason: currency codes are always Latin.
- In titles and pairs, a symbol that is a common word of the language (“in” means “to print” in Vietnamese) is worse than one that repeats the name: tables and lists do not show the name twice.
- In the copyright text, “commercially” is about using the site only. Copying and modifying need permission in every case.
- If you cannot reach the scale of the national weather service, say so in your report and in `style.md`. Do not write that the terms are official.

## Typography

- Use the punctuation, quotation marks and spaces of the language: « » with narrow no-break spaces in French, „ “ in German, full-width punctuation in Chinese and Japanese.
- Write numbers as the language does: "1,852 m" is "1 852 m" in French and "1.852 m" in German. A decimal point can become a comma. Check each one: a wrong separator changes the value.
- Use a no-break space between a number and its unit where the language puts a space.
- Capitals follow the language: only the first word of a title in most of them.

## Not translated

KingConv, mataf.io, GitHub, Cloudflare, CLDR, Unicode, BIPM, NIST, currency codes, unit symbols that people use as they are. If your language has its own common name for an organization, use it.
