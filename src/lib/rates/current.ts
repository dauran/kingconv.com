import { existsSync, readFileSync } from 'node:fs';
import { crossRate } from './age';
import { parseJson } from './parse';

const FILE = 'src/generated/rates.json';

if (!existsSync(FILE)) throw new Error(`${FILE} is missing: run "bun run rates" first.`);

/** Rates used by this build, written by scripts/fetch-rates.ts. Build time only. */
export const currentRates = parseJson(readFileSync(FILE, 'utf8'));

/** One clock for the whole build, so that pages agree with each other. */
export const buildTime = Date.now();

/**
 * Smallest amount people really use: nobody converts 1 rupiah or 1 dong. It follows the value of
 * the currency: 1 for the euro, 10 000 for the rupiah.
 */
export function usualAmount(code: string): number {
  const perEuro = crossRate(currentRates, 'EUR', code, buildTime)?.rate ?? 1;
  return 10 ** Math.max(Math.floor(Math.log10(perEuro)), 0);
}
