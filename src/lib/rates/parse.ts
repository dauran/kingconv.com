import type { Rate, Rates } from './types';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toIsoDate = (text: unknown): string | undefined => {
  if (typeof text !== 'string') return undefined;
  const time = Date.parse(text);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString().replace('.000Z', 'Z');
};

/**
 * Reads a response in the contract format. Throws if it is not one.
 * An entry without a usable number or date is left out: validation reports it as missing.
 */
export function parseJson(text: string): Rates {
  const data: unknown = JSON.parse(text);
  if (!isObject(data) || !isObject(data.rates)) throw new Error('unreadable response');
  const updatedAt = toIsoDate(data.updatedAt);
  if (typeof data.base !== 'string' || !updatedAt) throw new Error('missing base or date');

  const rates: Record<string, Rate> = {};
  for (const [code, entry] of Object.entries(data.rates)) {
    if (!isObject(entry) || typeof entry.rate !== 'number') continue;
    const date = toIsoDate(entry.updatedAt);
    if (date) rates[code] = { rate: entry.rate, updatedAt: date };
  }
  return { base: data.base, updatedAt, rates };
}

const tag = (xml: string, name: string): string =>
  new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1]?.trim() ?? '';

/** Converts the current mataf.io XML feed, quoted against the euro, to the contract format. */
export function parseXml(xml: string): Rates {
  const rates: Record<string, Rate> = {};
  let latest = '';
  for (const [, value = ''] of xml.matchAll(/<Value>([\s\S]*?)<\/Value>/g)) {
    const code = tag(value, 'dev');
    const rate = tag(value, 'taux');
    const updatedAt = toIsoDate(`${tag(value, 'date')} 00:00:00 UTC`);
    if (!/^[A-Z]{3}$/.test(code) || rate === '' || !updatedAt) continue;
    rates[code] = { rate: Number(rate), updatedAt };
    if (updatedAt > latest) latest = updatedAt;
  }
  if (!latest) throw new Error('unreadable response');
  // The feed has no base field: the euro itself must be quoted at 1.
  if (rates.EUR && rates.EUR.rate !== 1) throw new Error('the feed is not quoted against EUR');
  rates.EUR ??= { rate: 1, updatedAt: latest };
  return { base: 'EUR', updatedAt: latest, rates };
}
