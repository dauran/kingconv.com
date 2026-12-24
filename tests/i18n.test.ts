import { describe, expect, test } from 'bun:test';
import { locales } from '../src/data/locales';
import { units } from '../src/data/units';
import { readMessages, translator } from '../src/lib/i18n';
import { unitSymbol } from '../src/lib/names';
import {
  checkMessages,
  fingerprint,
  missingNames,
  type Notes,
  type Review,
  unapproved,
} from '../src/lib/review';

const notes: Notes = { a: { note: 'Title.', max: 20 }, b: { note: 'Label.', max: 5 } };
const source = { a: 'From {x} to {y}', b: 'Save' };
const check = (messages: Record<string, string>): string =>
  checkMessages(messages, source, notes).join('\n');

describe('mistakes in translations', () => {
  test('accepts a correct translation, and corrections of CLDR names', () => {
    expect(check({ a: 'De {x} à {y}', b: 'Oui', 'unit.km': 'km', 'currency.EUR': 'euro' })).toBe(
      '',
    );
  });

  test('finds each kind of mistake', () => {
    expect(check({ a: 'De {x} à {y}' })).toContain('missing text "b"');
    expect(check({ a: 'De {x}', b: 'Oui' })).toContain('uses {x} instead of {x, y}');
    expect(check({ a: 'De {x} à {y', b: 'Oui' })).toContain('broken variable');
    expect(check({ a: 'De {x} à {y}', b: 'Sauver' })).toContain('6 characters, maximum 5');
    expect(check({ a: 'De {x} à {y}', b: ' ' })).toContain('"b" is empty');
    expect(check({ a: 'De  {x} à {y}', b: 'Oui' })).toContain('stray spaces');
    expect(check({ a: 'De {x} à {y}', b: 'Oui', c: '?' })).toContain('unknown text "c"');
    expect(check({ a: 'De {x} à {y}', b: 'Oui', 'unit.zzz': '?' })).toContain('unknown text');
  });

  test('an optional text can be missing, but not wrong', () => {
    const optional: Notes = { ...notes, b: { note: 'Joke.', max: 5, optional: true } };
    expect(checkMessages({ a: 'De {x} à {y}' }, source, optional)).toEqual([]);
    expect(checkMessages({ a: 'De {x} à {y}', b: 'Sauver' }, source, optional)).toHaveLength(1);
  });

  test('counts characters as people see them', () => {
    expect(check({ a: '{x}{y}', b: 'कि॰मी' })).toBe('');
  });
});

describe('review', () => {
  const texts = new Map([['a', { source: 'Yes', target: 'Oui' }]]);
  const entry = (
    source: string,
    target: string,
    verdict: 'approved' | 'changes_requested',
  ): Review => ({
    a: { source: fingerprint(source), target: fingerprint(target), verdict, rounds: 1 },
  });

  test('an approval only holds for the texts that were read', () => {
    expect(unapproved(texts, entry('Yes', 'Oui', 'approved'))).toEqual([]);
    expect(unapproved(texts, {})).toEqual(['a']);
    expect(unapproved(texts, entry('Yes', 'Oui', 'changes_requested'))).toEqual(['a']);
    expect(unapproved(texts, entry('Yes!', 'Oui', 'approved'))).toEqual(['a']);
    expect(unapproved(texts, entry('Yes', 'Ouais', 'approved'))).toEqual(['a']);
  });
});

describe('languages', () => {
  test('48 distinct languages, with a valid address', () => {
    expect(new Set(locales.map(({ code }) => code)).size).toBe(48);
    for (const { code, tag } of locales) {
      expect(code).toMatch(/^[a-z]{2,3}(-[a-z]{4})?$/);
      expect(Intl.getCanonicalLocales(tag)).toEqual([tag]);
    }
  });

  test('published languages have a name for everything', () => {
    for (const locale of locales) {
      if (locale.published) expect(missingNames(locale)).toEqual([]);
    }
  });

  test('a missing text or variable stops the build', () => {
    expect(Object.keys(readMessages('en')).length).toBeGreaterThan(100);
    expect(() => translator('en')('nothing')).toThrow('missing text');
    expect(() => translator('en')('pair.title')).toThrow('needs');
  });
});

test('unit symbols follow the direction of the page, or equations are drawn in the wrong order', () => {
  for (const locale of locales.filter(({ published, dir }) => published && dir === 'rtl')) {
    for (const id of Object.values(units).flatMap(Object.keys)) {
      const symbol = unitSymbol(locale, id);
      expect(`${locale.code} ${id} ${/\p{Script=Arabic}/u.test(symbol)}`).toBe(
        `${locale.code} ${id} true`,
      );
    }
  }
});
