/**
 * Tools for the translator and the reviewer. See docs/i18n/README.md.
 *
 * bun scripts/review.ts source                 English texts with their context notes
 * bun scripts/review.ts target <lang>          texts of a language alone, to read them first
 * bun scripts/review.ts pending <lang>         texts to review: context, source and translation
 * bun scripts/review.ts names <lang>           names from CLDR, next to the English ones
 * bun scripts/review.ts requests <lang>        changes asked by the reviewer
 * bun scripts/review.ts record <lang> <file>   saves the verdicts of the reviewer
 */
import { findLocale, readMessages } from '../src/lib/i18n';
import {
  fingerprint,
  NAMES_KEY,
  namesList,
  readNotes,
  readReview,
  reviewable,
  reviewFile,
  unapproved,
} from '../src/lib/review';

/** After this many reviews, a person has to decide. */
const MAX_ROUNDS = 4;

interface Verdict {
  key: string;
  verdict: 'approved' | 'changes_requested';
  reason?: string;
  proposal?: string;
}

const [command, code = '', file = ''] = process.argv.slice(2);
const notes = readNotes();
const print = (data: unknown): void => console.log(JSON.stringify(data, null, 1));

switch (command) {
  case 'source':
    print(Object.entries(readMessages('en')).map(([key, text]) => ({ key, text, ...notes[key] })));
    break;

  case 'target':
    print(readMessages(findLocale(code).code));
    break;

  case 'pending': {
    const texts = reviewable(code);
    print(
      unapproved(texts, readReview(code)).map((key) =>
        key === NAMES_KEY
          ? { key, note: `Run: bun scripts/review.ts names ${code}` }
          : { key, ...texts.get(key), ...notes[key] },
      ),
    );
    break;
  }

  case 'names': {
    const english = namesList(findLocale('en')).split('\n');
    const local = namesList(findLocale(code)).split('\n');
    console.log(local.map((line, index) => `${english[index]}\n  ${line}`).join('\n'));
    break;
  }

  case 'requests':
    print(
      Object.entries(readReview(code)).flatMap(([key, entry]) =>
        entry.verdict === 'changes_requested' ? [{ key, ...entry }] : [],
      ),
    );
    break;

  case 'record': {
    const verdicts = (await Bun.file(file).json()) as Verdict[];
    const texts = reviewable(code);
    const review = readReview(code);
    for (const { key, verdict, reason, proposal } of verdicts) {
      const text = texts.get(key);
      if (!text) throw new Error(`unknown text: ${key}`);
      if (verdict !== 'approved' && verdict !== 'changes_requested') {
        throw new Error(`${key}: unknown verdict "${verdict}"`);
      }
      if (verdict === 'changes_requested' && !reason) throw new Error(`${key}: a reason is needed`);
      review[key] = {
        source: fingerprint(text.source),
        target: fingerprint(text.target),
        verdict,
        rounds: (review[key]?.rounds ?? 0) + 1,
        ...(verdict === 'changes_requested' && { reason, proposal }),
      };
    }
    for (const key of Object.keys(review)) if (!texts.has(key)) delete review[key];
    const lines = [...texts.keys()].flatMap((key) =>
      review[key] ? [`${JSON.stringify(key)}: ${JSON.stringify(review[key])}`] : [],
    );
    await Bun.write(reviewFile(code), `{\n${lines.join(',\n')}\n}\n`);
    const pending = unapproved(texts, review);
    console.log(`${code}: ${texts.size - pending.length}/${texts.size} approved`);
    if (pending.length > 0) console.log(`To correct or review: ${pending.join(', ')}`);
    const stuck = pending.filter((key) => (review[key]?.rounds ?? 0) >= MAX_ROUNDS);
    if (stuck.length > 0) console.log(`A person must decide: ${stuck.join(', ')}`);
    break;
  }

  default:
    console.error('Unknown command. See the top of scripts/review.ts.');
    process.exit(1);
}
