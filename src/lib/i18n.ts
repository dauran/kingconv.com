import { existsSync, readFileSync } from 'node:fs';
import { type Locale, locales } from '../data/locales';

export type Messages = Readonly<Record<string, string>>;

/** Text that a language can add to correct a name or a symbol taken from CLDR. */
export const isOverride = (key: string): boolean => /^(?:unit|symbol|currency)\.\w+$/.test(key);

const cache = new Map<string, Messages>();

export function readMessages(code: string): Messages {
  const known = cache.get(code);
  if (known) return known;
  const file = `src/i18n/${code}/messages.json`;
  const messages: Messages = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  cache.set(code, messages);
  return messages;
}

export function findLocale(code: string): Locale {
  const locale = locales.find((item) => item.code === code);
  if (!locale) throw new Error(`unknown language: ${code}`);
  return locale;
}

export type Translate = (key: string, values?: Record<string, string>) => string;

/** Gives the texts of a language. A missing text or variable stops the build. */
export function translator(code: string): Translate {
  const messages = readMessages(code);
  return (key, values = {}) => {
    const text = messages[key];
    if (text === undefined) throw new Error(`${code}: missing text "${key}"`);
    return text.replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = values[name];
      if (value === undefined) throw new Error(`${code}: "${key}" needs {${name}}`);
      return value;
    });
  };
}
