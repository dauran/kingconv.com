import { describe, expect, test } from 'bun:test';
import { checkPage, findAssets, isForbiddenFile, LIMITS } from '../src/lib/budget';

// Random content does not compress, so its gzip size is close to its raw size.
const noise = (bytes: number): Uint8Array => crypto.getRandomValues(new Uint8Array(bytes));
const files =
  (content: Record<string, Uint8Array>) =>
  (url: string): Uint8Array | undefined =>
    content[url];

describe('page weight budget', () => {
  test('accepts a light page', () => {
    const html = '<link rel="stylesheet" href="/a.css"><script type="module" src="/a.js"></script>';
    expect(checkPage(html, files({ '/a.css': noise(100), '/a.js': noise(100) }))).toEqual([]);
  });

  test('rejects heavy HTML, counted in bytes and not in characters', () => {
    expect(checkPage('a'.repeat(LIMITS.html), files({}))).toEqual([]);
    expect(checkPage('ก'.repeat(LIMITS.html / 3 + 1), files({}))[0]).toContain('HTML is');
  });

  test('rejects heavy CSS and JavaScript', () => {
    const html = '<link rel=stylesheet href=/a.css><script src=/a.js></script>';
    const problems = checkPage(html, files({ '/a.css': noise(4_100), '/a.js': noise(5_100) }));
    expect(problems.join()).toContain('CSS is');
    expect(problems.join()).toContain('JavaScript is');
  });

  test('counts inline scripts but not structured data', () => {
    const text = Buffer.from(noise(6_000)).toString('base64');
    expect(checkPage(`<script>${text}</script>`, files({})).join()).toContain('JavaScript is');
    expect(checkPage(`<script type="application/ld+json">${text}</script>`, files({}))).toEqual([]);
  });

  test('counts data files in the first visit', () => {
    const html = '<king-conv data-rates="/r.json" data-names="/n/"></king-conv>';
    const problems = checkPage(
      html,
      files({
        '/r.json': noise(9_000),
        '/n/units.json': noise(9_000),
        '/n/currency.json': noise(9_000),
      }),
    );
    expect(problems.join()).toContain('first visit');
  });

  test('rejects missing and third-party resources', () => {
    const html = '<script src="https://example.com/x.js"></script><img src="/missing.svg">';
    expect(checkPage(html, files({}))).toHaveLength(2);
  });

  test('rejects a second stylesheet', () => {
    const html = '<link rel="stylesheet" href="/a.css"><link rel="stylesheet" href="/b.css">';
    const resolve = files({ '/a.css': noise(10), '/b.css': noise(10) });
    expect(checkPage(html, resolve)).toEqual(['more than one stylesheet']);
  });

  test('knows fonts and raster images', () => {
    expect(isForbiddenFile('x/a.woff2')).toBe(true);
    expect(isForbiddenFile('x/a.PNG')).toBe(true);
    expect(isForbiddenFile('favicon.svg')).toBe(false);
  });

  test('reads assets whatever the quoting', () => {
    expect(findAssets("<link href='/a.css' rel='stylesheet'><link rel=icon href=/i.svg>")).toEqual({
      css: ['/a.css'],
      js: [],
      other: ['/i.svg'],
    });
  });
});
