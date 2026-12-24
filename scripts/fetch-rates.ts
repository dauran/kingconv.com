/**
 * Fetches the exchange rates, validates them and writes the file the build reads.
 *
 * Environment:
 * - RATES_SOURCE: fixture (default), xml or json
 * - RATES_JSON_URL: address of the JSON API, for the json source
 * - RATES_PUBLISHED_URL: where to read the last published rates, by default on SITE_URL and BASE_PATH
 * - RATES_ALLOW_CHANGE: codes allowed to move by more than 20 %, separated by commas or spaces
 * - PRODUCTION: when set, the fixture is refused
 *
 * Exit code: 0 when all is fine, 2 when the file is usable but something was refused (deploy, then
 * fail the workflow), 1 when there is nothing to publish (do not deploy).
 */
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { currencies } from '../src/data/currencies';
import { parseJson, parseXml } from '../src/lib/rates/parse';
import type { Rates } from '../src/lib/rates/types';
import { validateRates } from '../src/lib/rates/validate';

const OUTPUT = 'src/generated/rates.json';
const FIXTURE = 'tests/fixtures/rates.json';
const XML_URL = 'https://www.mataf.io/api/conv/app/v1/iphone';

const env = process.env;
const source = env.RATES_SOURCE || 'fixture';

const stop = (message: string): never => {
  console.error(message);
  process.exit(1);
};

/** Retries network errors and 5xx. Gives undefined on 404. */
async function download(url: string): Promise<string | undefined> {
  let failure: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await Bun.sleep(2000 * attempt);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (response.ok) return await response.text();
      if (response.status === 404) return undefined;
      // Who refuses, and why: a proxy in front of the server is told apart from the server itself.
      const from = response.headers.get('server') ?? 'unknown server';
      const page = await response.text();
      const reason = /<title>([^<]{1,100})/i.exec(page)?.[1] ?? page.slice(0, 100);
      failure = new Error(`HTTP ${response.status} from ${from}: ${reason.trim()}`);
    } catch (error) {
      failure = error;
    }
  }
  throw new Error(`${url}: ${failure instanceof Error ? failure.message : failure}`);
}

async function readSource(): Promise<Rates> {
  if (source === 'xml') return parseXml((await download(XML_URL)) ?? '');
  if (source === 'json') {
    if (!env.RATES_JSON_URL) return stop('RATES_JSON_URL is required with RATES_SOURCE=json.');
    return parseJson((await download(env.RATES_JSON_URL)) ?? '');
  }
  // The fixture is a real snapshot, moved to today so that development pages show rates.
  const fixture = parseJson(await Bun.file(FIXTURE).text());
  const updatedAt = `${new Date().toISOString().slice(0, 10)}T00:00:00Z`;
  for (const rate of Object.values(fixture.rates)) rate.updatedAt = updatedAt;
  return { ...fixture, updatedAt };
}

async function readPrevious(): Promise<Rates | undefined> {
  if (source === 'fixture') return undefined;
  const base = (env.BASE_PATH ?? '/').replace(/\/*$/, '/');
  const url =
    env.RATES_PUBLISHED_URL ||
    (env.SITE_URL && new URL(`${base}data/rates.json`, env.SITE_URL).href);
  if (!url) return undefined;
  const text = await download(url);
  return text === undefined ? undefined : parseJson(text);
}

if (!['fixture', 'xml', 'json'].includes(source)) stop(`Unknown RATES_SOURCE: ${source}`);
if (source === 'fixture' && env.PRODUCTION) stop('The fixture is forbidden in production.');

// Without the last published rates, a suspicious change cannot be seen: better not to deploy.
const previous = await readPrevious().catch((error: Error) =>
  stop(`Cannot read the published rates: ${error.message}`),
);
const candidate = await readSource().catch((error: Error) => {
  console.error(`Cannot read the source: ${error.message}`);
  return undefined;
});

const { rates, problems } = validateRates(candidate, {
  currencies,
  previous,
  allowChange: (env.RATES_ALLOW_CHANGE ?? '')
    .toUpperCase()
    .split(/[\s,]+/)
    .filter(Boolean),
  now: Date.now(),
});
for (const problem of problems) console.error(`::error::Exchange rates: ${problem}`);
if (!rates || Object.keys(rates.rates).length === 0) stop('No valid rate to publish.');

await mkdir(dirname(OUTPUT), { recursive: true });
await Bun.write(OUTPUT, JSON.stringify(rates));
console.log(
  `${Object.keys(rates?.rates ?? {}).length} rates written from "${source}", dated ${rates?.updatedAt}` +
    `${previous ? '' : ' (no published rates to compare with)'}`,
);
process.exit(problems.length > 0 ? 2 : 0);
