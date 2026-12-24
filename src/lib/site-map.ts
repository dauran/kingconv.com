import { currencies, directedCurrencyPairs } from '../data/currencies';
import { publishedLocales } from '../data/locales';
import { categories, directedPairs } from '../data/units/pages';

/** Paths of every page of a language, without the language. The same list for all of them. */
export const pagePaths: readonly string[] = [
  '',
  ...categories.map((id) => `${id}/`),
  ...directedPairs.map(({ category, from, to }) => `${category}/${from}-${to}/`),
  ...currencies.map((code) => `currency/${code}/`),
  ...directedCurrencyPairs.map(([from, to]) => `currency/${from}-${to}/`),
  'about/',
  'legal/',
  'privacy/',
];

/**
 * Sitemap of a language. It also carries the links between languages (hreflang): in the pages,
 * they would add 4.5 kB to each one.
 */
export function sitemap(code: string, url: (path: string) => string): string {
  const entries = pagePaths.map((path) => {
    const alternates = publishedLocales
      .map((locale) => link(locale.tag, url(`${locale.code}/${path}`)))
      .join('');
    // The language list is the default page: it is only an equivalent of the home pages.
    const fallback = path === '' ? link('x-default', url('')) : '';
    return `<url><loc>${url(`${code}/${path}`)}</loc>${alternates}${fallback}</url>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' +
    `${entries.join('')}</urlset>`
  );
}

const link = (hreflang: string, href: string): string =>
  `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`;

export const sitemapIndex = (url: (path: string) => string): string =>
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  publishedLocales
    .map(({ code }) => `<sitemap><loc>${url(`sitemaps/${code}.xml.gz`)}</loc></sitemap>`)
    .join('') +
  '</sitemapindex>';
