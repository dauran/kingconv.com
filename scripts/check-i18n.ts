/**
 * Checks the translations. Fails if a published language has a mistake or a text that is not
 * approved. Languages being translated only give a summary.
 * Usage: bun scripts/check-i18n.ts [language]
 */
import { existsSync } from 'node:fs';
import { locales } from '../src/data/locales';
import { findLocale, readMessages } from '../src/lib/i18n';
import {
  checkMessages,
  missingNames,
  readNotes,
  readReview,
  reviewable,
  unapproved,
} from '../src/lib/review';

const only = process.argv[2];
const source = readMessages('en');
const notes = readNotes();
let failed = false;

for (const { code, published } of locales) {
  if (only && code !== only) continue;
  if (!existsSync(`src/i18n/${code}/messages.json`)) {
    if (published || only) {
      console.error(`${code}: no translation`);
      failed = true;
    }
    continue;
  }
  const problems = [
    ...checkMessages(readMessages(code), source, notes),
    ...missingNames(findLocale(code)).map((key) => `no name in CLDR: add "${key}"`),
  ];
  const pending = unapproved(reviewable(code), readReview(code));
  const state = published ? 'published' : 'not published';
  console.log(
    `${code} (${state}): ${problems.length} problem(s), ${pending.length} text(s) to review`,
  );
  if (published || only) {
    for (const problem of problems) console.error(`- ${code}: ${problem}`);
    if (pending.length > 0) {
      const more = pending.length > 10 ? ` and ${pending.length - 10} more` : '';
      console.error(`- ${code}: not approved: ${pending.slice(0, 10).join(', ')}${more}`);
    }
    if (problems.length > 0 || pending.length > 0) failed = true;
  }
}
process.exit(failed ? 1 : 0);
