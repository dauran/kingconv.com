import { readFileSync } from 'node:fs';
import type { Locale } from '../data/locales';
import { units } from '../data/units';
import { readMessages } from './i18n';

/** Names of units, currencies and countries, from CLDR. Build time only. */

const CLDR_UNITS: Readonly<Record<string, string>> = {
  mm: 'length-millimeter',
  cm: 'length-centimeter',
  m: 'length-meter',
  km: 'length-kilometer',
  in: 'length-inch',
  ft: 'length-foot',
  yd: 'length-yard',
  mi: 'length-mile',
  nmi: 'length-nautical-mile',
  cm2: 'area-square-centimeter',
  m2: 'area-square-meter',
  ha: 'area-hectare',
  km2: 'area-square-kilometer',
  in2: 'area-square-inch',
  ft2: 'area-square-foot',
  yd2: 'area-square-yard',
  ac: 'area-acre',
  mi2: 'area-square-mile',
  ml: 'volume-milliliter',
  cl: 'volume-centiliter',
  l: 'volume-liter',
  m3: 'volume-cubic-meter',
  in3: 'volume-cubic-inch',
  ft3: 'volume-cubic-foot',
  mg: 'mass-milligram',
  g: 'mass-gram',
  kg: 'mass-kilogram',
  t: 'mass-tonne',
  oz: 'mass-ounce',
  lb: 'mass-pound',
  st: 'mass-stone',
  c: 'temperature-celsius',
  f: 'temperature-fahrenheit',
  k: 'temperature-kelvin',
  ms: 'speed-meter-per-second',
  kmh: 'speed-kilometer-per-hour',
  mph: 'speed-mile-per-hour',
  kn: 'speed-knot',
  bft: 'speed-beaufort',
  pa: 'pressure-pascal',
  hpa: 'pressure-hectopascal',
  kpa: 'pressure-kilopascal',
  bar: 'pressure-bar',
  atm: 'pressure-atmosphere',
  psi: 'pressure-pound-force-per-square-inch',
  mmhg: 'pressure-millimeter-ofhg',
  inhg: 'pressure-inch-ofhg',
};

/** Units CLDR does not have, but whose two halves it knows how to put together. */
const CLDR_RATIOS: Readonly<Record<string, readonly [unit: string, per: string]>> = {
  minkm: ['duration-minute', 'length-kilometer'],
};

/** Symbols that are the same in every language, whatever CLDR says. */
const FIXED_SYMBOLS: Readonly<Record<string, string>> = { r: '°R', psi: 'psi', bft: 'Bft' };

interface CldrUnit {
  displayName?: string;
  perUnitPattern?: string;
  'unitPattern-count-other'?: string;
}
interface CldrUnits {
  long: Record<string, CldrUnit>;
  short: Record<string, CldrUnit>;
}

const files = new Map<string, unknown>();

/** Reads a file of a CLDR package, and goes down to the given branch. */
function readCldr<T>(path: string, ...branch: string[]): T {
  let data = files.get(path);
  if (data === undefined) {
    data = JSON.parse(readFileSync(`node_modules/${path}`, 'utf8'));
    files.set(path, data);
  }
  for (const key of branch) data = (data as Record<string, unknown>)[key];
  if (data === undefined) throw new Error(`${path}: no ${branch.join('.')}`);
  return data as T;
}

const cldrUnits = ({ cldr }: Locale): CldrUnits =>
  readCldr(`cldr-units-full/main/${cldr}/units.json`, 'main', cldr, 'units');

const nameIn = (names: Record<string, CldrUnit>, id = ''): string | undefined =>
  names[id]?.displayName;

const symbolIn = (names: Record<string, CldrUnit>, id = ''): string | undefined =>
  names[id]?.['unitPattern-count-other']?.replace('{0}', '').trim();

/** Name of a unit according to CLDR, usually plural and in the nominative. */
export function cldrUnitName(locale: Locale, unit: string): string | undefined {
  const { long } = cldrUnits(locale);
  const [id = CLDR_UNITS[unit], per = ''] = CLDR_RATIOS[unit] ?? [];
  const name = nameIn(long, id);
  return per ? name && long[per]?.perUnitPattern?.replace('{0}', name) : name;
}

export function cldrUnitSymbol(locale: Locale, unit: string): string | undefined {
  const { short } = cldrUnits(locale);
  const [id = CLDR_UNITS[unit], per = ''] = CLDR_RATIOS[unit] ?? [];
  const symbol = FIXED_SYMBOLS[unit] ?? symbolIn(short, id);
  // The point of an abbreviation goes before a slash: "min/km".
  return per
    ? symbol && short[per]?.perUnitPattern?.replace('{0}', symbol.replace(/\.$/, ''))
    : symbol;
}

export const cldrCurrencyName = ({ cldr }: Locale, code: string): string | undefined =>
  readCldr<Record<string, { displayName?: string }>>(
    `cldr-numbers-full/main/${cldr}/currencies.json`,
    'main',
    cldr,
    'numbers',
    'currencies',
  )[code]?.displayName;

const required = (text: string | undefined, locale: Locale, what: string): string => {
  if (!text) throw new Error(`${locale.code}: no name for ${what}`);
  return text;
};

export const unitName = (locale: Locale, unit: string): string =>
  required(
    readMessages(locale.code)[`unit.${unit}`] ?? cldrUnitName(locale, unit),
    locale,
    `unit ${unit}`,
  );

export const unitSymbol = (locale: Locale, unit: string): string =>
  required(
    readMessages(locale.code)[`symbol.${unit}`] ?? cldrUnitSymbol(locale, unit),
    locale,
    `symbol ${unit}`,
  );

export const currencyName = (locale: Locale, code: string): string =>
  required(
    readMessages(locale.code)[`currency.${code}`] ?? cldrCurrencyName(locale, code),
    locale,
    `currency ${code}`,
  );

/** First letter in upper case, for headings and menus. */
export const capitalize = (text: string, { tag }: Locale): string => {
  const [first = ''] = text;
  return first.toLocaleUpperCase(tag) + text.slice(first.length);
};

export const unitsOf = (category: string): string[] =>
  category === 'wind-force'
    ? ['kmh', 'mph', 'kn', 'ms', 'bft']
    : Object.keys(units[category] ?? {});

/** Not a country, or nobody lives there: useless on a currency page. */
const SKIPPED_REGIONS = new Set(['EU', 'IC', 'EA', 'DG', 'TA', 'IO', 'UM', 'BV', 'HM', 'TF', 'GS']);

type Tenders = Record<string, { _from?: string; _to?: string; _tender?: string }>[];

/** Names of the countries and territories where a currency is legal tender today, sorted. */
export function currencyCountries(locale: Locale, code: string): string[] {
  const regions = readCldr<Record<string, Tenders>>(
    'cldr-core/supplemental/currencyData.json',
    'supplemental',
    'currencyData',
    'region',
  );
  const names = readCldr<Record<string, string>>(
    `cldr-localenames-full/main/${locale.cldr}/territories.json`,
    'main',
    locale.cldr,
    'localeDisplayNames',
    'territories',
  );
  return Object.entries(regions)
    .filter(
      ([region, tenders]) =>
        !SKIPPED_REGIONS.has(region) &&
        tenders.some((tender) => {
          const period = tender[code];
          return period && !period._to && period._tender !== 'false';
        }),
    )
    .map(([region]) => names[region] ?? region)
    .sort(new Intl.Collator(locale.tag).compare);
}
