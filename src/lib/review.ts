import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { currencies } from '../data/currencies';
import type { Locale } from '../data/locales';
import { units } from '../data/units';
import { findLocale, isOverride, type Messages, readMessages } from './i18n';
import { currencyName, unitName, unitSymbol, unitsOf } from './names';

/** Checks of the translations, and state of their review. Used by scripts, never by the pages. */

export interface Note {
  note: string;
  max: number;
  /** The page does without it: a language can be published before it is translated. */
  optional?: true;
}
export type Notes = Readonly<Record<string, Note>>;

export interface ReviewEntry {
  /** Fingerprints of the texts the reviewer read. If one changes, the review no longer holds. */
  source: string;
  target: string;
  verdict: 'approved' | 'changes_requested';
  /** Number of times the text was reviewed. */
  rounds: number;
  reason?: string;
  proposal?: string;
}
export type Review = Record<string, ReviewEntry>;

/** Stands for the list of names of units and currencies taken from CLDR, reviewed as a whole. */
export const NAMES_KEY = '@names';

export const fingerprint = (text: string): string =>
  createHash('sha256').update(text).digest('hex').slice(0, 12);

const readJson = <T>(file: string, fallback: T): T =>
  existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback;

export const readNotes = (): Notes => readJson<Notes>('src/i18n/notes.json', {});
export const reviewFile = (code: string): string => `src/i18n/${code}/review.json`;
export const readReview = (code: string): Review => readJson<Review>(reviewFile(code), {});

const NO_NAME = '(to translate)';

/** A name that only exists in the texts of the language is unknown until they are translated. */
const orMissing = (name: () => string): string => {
  try {
    return name();
  } catch {
    return NO_NAME;
  }
};

/** Names shown on the site for a language, one per line: identifier, name, symbol. */
export const namesList = (locale: Locale): string =>
  [
    ...[...Object.keys(units), 'wind-force'].flatMap((category) =>
      unitsOf(category).map(
        (id) =>
          `unit.${id}\t${orMissing(() => unitName(locale, id))}\t` +
          `symbol.${id}\t${orMissing(() => unitSymbol(locale, id))}`,
      ),
    ),
    ...currencies.map((code) => `currency.${code}\t${orMissing(() => currencyName(locale, code))}`),
  ]
    .filter((line, index, lines) => lines.indexOf(line) === index)
    .join('\n');

/** English text a translation is compared with. Overrides replace a name taken from CLDR. */
export function sourceOf(key: string): string | undefined {
  const text = readMessages('en')[key];
  if (text !== undefined || !isOverride(key)) return text;
  const english = findLocale('en');
  const [kind, id = ''] = key.split('.');
  try {
    if (kind === 'currency') return currencyName(english, id);
    return kind === 'unit' ? unitName(english, id) : unitSymbol(english, id);
  } catch {
    return undefined;
  }
}

const variables = (text: string): string =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name))].sort().join(', ');

/** Mistakes a program can see: missing or unknown texts, variables, length, stray spaces. */
export function checkMessages(messages: Messages, source: Messages, notes: Notes): string[] {
  const problems = Object.keys(source)
    // A correction of CLDR made for English has no note, and concerns no other language.
    .filter((key) => messages[key] === undefined && notes[key] && !notes[key].optional)
    .map((key) => `missing text "${key}"`);
  for (const [key, text] of Object.entries(messages)) {
    const original = source[key];
    if (original === undefined || !notes[key]) {
      if (original !== undefined && !isOverride(key)) problems.push(`"${key}" has no context note`);
      else if (!isOverride(key) || sourceOf(key) === undefined)
        problems.push(`unknown text "${key}"`);
      else if (!text) problems.push(`"${key}" is empty`);
      continue;
    }
    if (!text.trim()) problems.push(`"${key}" is empty`);
    if (text !== text.trim() || / {2}/.test(text)) problems.push(`"${key}" has stray spaces`);
    if (variables(text) !== variables(original)) {
      problems.push(`"${key}" uses {${variables(text)}} instead of {${variables(original)}}`);
    }
    if (/[{}]/.test(text.replace(/\{\w+\}/g, ''))) problems.push(`"${key}" has a broken variable`);
    const length = [...new Intl.Segmenter().segment(text)].length;
    const { max } = notes[key];
    if (length > max) problems.push(`"${key}" has ${length} characters, maximum ${max}`);
  }
  return problems;
}

/** Names that neither CLDR nor the texts of the language give. */
export const missingNames = (locale: Locale): string[] =>
  namesList(locale)
    .split('\n')
    .flatMap((line) => {
      const [name = '', text, symbol, sign] = line.split('\t');
      return [text === NO_NAME ? [name] : [], sign === NO_NAME && symbol ? [symbol] : []].flat();
    });

/** Texts to review: everything written for the language, plus the names from CLDR. */
export function reviewable(code: string): Map<string, { source: string; target: string }> {
  const locale = findLocale(code);
  const texts = new Map<string, { source: string; target: string }>();
  for (const [key, target] of Object.entries(readMessages(code))) {
    texts.set(key, { source: sourceOf(key) ?? '', target });
  }
  texts.set(NAMES_KEY, { source: namesList(findLocale('en')), target: namesList(locale) });
  return texts;
}

/** Texts whose current version is not approved by a reviewer. */
export function unapproved(
  texts: ReadonlyMap<string, { source: string; target: string }>,
  review: Review,
): string[] {
  return [...texts].flatMap(([key, { source, target }]) => {
    const entry = review[key];
    const valid =
      entry?.verdict === 'approved' &&
      entry.source === fingerprint(source) &&
      entry.target === fingerprint(target);
    return valid ? [] : [key];
  });
}
