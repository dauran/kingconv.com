/** Paths are relative to the root of the site, without a leading slash: "fr/length/km-mi/". */

/**
 * Relative link from a page to another. Shorter than an absolute one, repeated on every page, and
 * valid whatever the address and the folder of the site.
 */
export function relativeLink(from: string, to: string): string {
  const source = from.split('/').slice(0, -1);
  const target = to.split('/');
  let common = 0;
  while (
    common < source.length &&
    common < target.length - 1 &&
    source[common] === target[common]
  ) {
    common += 1;
  }
  return '../'.repeat(source.length - common) + target.slice(common).join('/') || './';
}

const base = import.meta.env.BASE_URL.replace(/\/*$/, '/');

/** Full address, for canonical links, sitemaps and structured data. */
export const absoluteUrl = (path: string): string =>
  new URL(base + path, import.meta.env.SITE).href;

/** The site is only open to search engines on its final domain. */
export const isIndexable = new URL(import.meta.env.SITE).hostname === 'kingconv.com';
