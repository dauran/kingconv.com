import { existsSync, readFileSync } from 'node:fs';
import { parseJson } from './parse';

const FILE = 'src/generated/rates.json';

if (!existsSync(FILE)) throw new Error(`${FILE} is missing: run "bun run rates" first.`);

/** Rates used by this build, written by scripts/fetch-rates.ts. Build time only. */
export const currentRates = parseJson(readFileSync(FILE, 'utf8'));

/** One clock for the whole build, so that pages agree with each other. */
export const buildTime = Date.now();
