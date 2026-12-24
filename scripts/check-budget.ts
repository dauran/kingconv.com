/**
 * Measures every generated page and fails if one is too heavy.
 * Usage: bun scripts/check-budget.ts [dist]
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { checkPage, gzipSize, isForbiddenFile, LIMITS } from '../src/lib/budget';

const root = process.argv[2] ?? 'dist';
const base = (process.env.BASE_PATH ?? '/').replace(/\/*$/, '/');
if (!existsSync(root)) {
  console.error(`${root} does not exist: build the site first.`);
  process.exit(1);
}

const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name));

const problems: string[] = [];
const cache = new Map<string, Uint8Array | undefined>();
let siteSize = 0;
let pages = 0;
let htmlTotal = 0;
let heaviest = { size: 0, path: '' };

for (const file of files) {
  const path = relative(root, file);
  siteSize += statSync(file).size;
  if (isForbiddenFile(path)) problems.push(`${path}: fonts and raster images are forbidden`);
  if (!path.endsWith('.html')) continue;

  const html = readFileSync(file, 'utf8');
  const size = Buffer.byteLength(html);
  pages += 1;
  htmlTotal += size;
  if (size > heaviest.size) heaviest = { size, path };

  const resolve = (url: string): Uint8Array | undefined => {
    const clean = url.replace(/[?#].*$/, '');
    const target = clean.startsWith('/')
      ? clean.slice(clean.startsWith(base) ? base.length : 1)
      : posix.join(posix.dirname(path), clean);
    if (!cache.has(target)) {
      const full = join(root, target);
      cache.set(target, existsSync(full) ? readFileSync(full) : undefined);
    }
    return cache.get(target);
  };
  for (const problem of checkPage(html, resolve)) problems.push(`${path}: ${problem}`);
}

const kb = (bytes: number): string => `${(bytes / 1000).toFixed(1)} kB`;
const mb = (bytes: number): string => `${(bytes / 1_000_000).toFixed(1)} MB`;

if (pages === 0) problems.push('no page found');
if (siteSize > LIMITS.siteMaximum) {
  problems.push(`the site is ${mb(siteSize)}, maximum ${mb(LIMITS.siteMaximum)}`);
} else if (siteSize > LIMITS.siteWarning) {
  console.warn(`::warning::The site is ${mb(siteSize)}, close to the limit.`);
}

console.log(`Pages: ${pages}, site: ${mb(siteSize)}`);
console.log(
  `HTML: average ${kb(htmlTotal / Math.max(pages, 1))}, heaviest ${kb(heaviest.size)} (${heaviest.path})`,
);
for (const [path, content] of cache) {
  if (content) console.log(`  ${path}: ${kb(gzipSize(content))} gzip`);
}

if (problems.length > 0) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems.slice(0, 50)) console.error(`- ${problem}`);
  process.exit(1);
}
