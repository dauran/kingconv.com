import { type Locale, publishedLocales } from '../data/locales';
import { findLocale, readMessages, type Translate, translator } from './i18n';
import { capitalize, currencyName, unitName, unitSymbol } from './names';
import { formatMeasure, type NumberStyle } from './number';
import { numberStyle } from './number-style';
import { relativeLink } from './paths';

/** Everything a page needs to write itself in its language. */
export interface PageContext {
  locale: Locale;
  /** Path of the page inside its language: "length/km-mi/". */
  path: string;
  t: Translate;
  /** Text that only some languages have, such as the jokes of the mascot. */
  maybe: (key: string, values?: Record<string, string>) => string | undefined;
  style: NumberStyle;
  /** Between two names: "→", or "←" from right to left. Currency codes always take "→". */
  arrow: string;
  /** Relative link to another page of the same language. */
  link: (path: string) => string;
  /** Name of a unit, as written in a sentence, or alone with a capital. */
  unit: (id: string) => string;
  Unit: (id: string) => string;
  symbol: (id: string) => string;
  currency: (code: string) => string;
  /** Number with up to 7 significant digits. */
  number: (value: number) => string;
  date: (iso: string) => string;
  /** 0.006 gives "0.6%", as written in the language. */
  percent: (value: number) => string;
}

const styles = new Map<string, NumberStyle>();
const dates = new Map<string, Intl.DateTimeFormat>();

const memo = <T>(cache: Map<string, T>, key: string, create: () => T): T => {
  let value = cache.get(key);
  if (value === undefined) {
    value = create();
    cache.set(key, value);
  }
  return value;
};

export function pageContext(code: string, path: string): PageContext {
  const locale = findLocale(code);
  const format = locale.format ?? locale.tag;
  const style = memo(styles, code, () => numberStyle(format));
  const dateFormat = memo(
    dates,
    code,
    () => new Intl.DateTimeFormat(format, { dateStyle: 'long', timeZone: 'UTC' }),
  );
  const t = translator(code);
  return {
    locale,
    path,
    t,
    maybe: (key, values) => (readMessages(code)[key] === undefined ? undefined : t(key, values)),
    style,
    arrow: locale.dir === 'rtl' ? '←' : '→',
    link: (target) => relativeLink(`${code}/${path}`, `${code}/${target}`),
    unit: (id) => unitName(locale, id),
    Unit: (id) => capitalize(unitName(locale, id), locale),
    symbol: (id) => unitSymbol(locale, id),
    currency: (id) => capitalize(currencyName(locale, id), locale),
    number: (value) => formatMeasure(value, style),
    date: (iso) => dateFormat.format(new Date(iso)),
    percent: (value) =>
      new Intl.NumberFormat(format, { style: 'percent', maximumFractionDigits: 1 }).format(value),
  };
}

/** Static paths of a page type: the same list for every published language. */
export const forEachLocale = <P extends Record<string, string>, Q>(
  pages: readonly { params: P; props?: Q }[],
) =>
  publishedLocales.flatMap(({ code }) =>
    pages.map(({ params, props }) => ({ params: { ...params, lang: code }, props: props as Q })),
  );
