import { gzipSync } from 'node:zlib';

/** Page weight limits, in bytes. Do not raise them without the owner's agreement. */
export const LIMITS = {
  html: 12_000,
  firstVisitGzip: 25_000,
  jsGzip: 5_000,
  cssGzip: 4_000,
  siteWarning: 400_000_000,
  siteMaximum: 600_000_000,
} as const;

const RASTER = /\.(?:png|jpe?g|gif|webp|avif|bmp|ico)$/i;
const FONT = /\.(?:woff2?|ttf|otf|eot)$/i;

export const gzipSize = (content: string | Uint8Array): number =>
  gzipSync(content, { level: 6 }).length;

/** Files a page downloads by itself, as written in its HTML. */
export interface PageAssets {
  css: string[];
  js: string[];
  /** Icons, preloads and data files the page declares. */
  other: string[];
}

const attribute = (tag: string, name: string): string | undefined => {
  const match = new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return match?.[1] ?? match?.[2] ?? match?.[3];
};

export function findAssets(html: string): PageAssets {
  const assets: PageAssets = { css: [], js: [], other: [] };
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    const src = attribute(tag, 'src');
    if (src) assets.js.push(src);
  }
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const rel = attribute(tag, 'rel')?.toLowerCase();
    const href = attribute(tag, 'href');
    if (!rel || !href) continue;
    if (rel === 'stylesheet') assets.css.push(href);
    else if (rel === 'modulepreload') assets.js.push(href);
    else if (rel === 'icon' || rel === 'preload' || rel === 'prefetch') assets.other.push(href);
  }
  for (const [tag] of html.matchAll(/<(?:img|source|iframe|video|audio|embed)\b[^>]*>/gi)) {
    const src = attribute(tag, 'src') ?? attribute(tag, 'srcset');
    if (src) assets.other.push(src);
  }
  // Files the converter may fetch. Someone who opens every list downloads them all.
  for (const [, name, url] of html.matchAll(/\sdata-(rates|names)="([^"]+)"/gi)) {
    if (name === 'names') assets.other.push(`${url}units.json`, `${url}currency.json`);
    else if (url) assets.other.push(url);
  }
  return assets;
}

/** Images the stylesheet refers to, as addresses usable from the page. */
export function findCssAssets(css: string, href: string): string[] {
  const folder = href.replace(/[^/]*$/, '');
  return [...css.matchAll(/url\((["']?)([^"')]+)\1\)/g)]
    .map(([, , url = '']) => url)
    .filter((url) => !url.startsWith('data:'))
    .map((url) => (/^(?:[a-z]+:)?\//i.test(url) ? url : folder + url));
}

/** Gives the content of a file of the site from the URL a page uses, or undefined if missing. */
export type Resolve = (url: string) => Uint8Array | undefined;

/** Lists every budget rule a page breaks. An empty list means the page is fine. */
export function checkPage(html: string, resolve: Resolve): string[] {
  const problems: string[] = [];
  const size = Buffer.byteLength(html);
  if (size > LIMITS.html) problems.push(`HTML is ${size} B, maximum ${LIMITS.html} B`);

  const assets = findAssets(html);
  const weigh = (urls: string[]): number => {
    let total = 0;
    for (const url of new Set(urls)) {
      if (/^(?:[a-z]+:)?\/\//i.test(url)) {
        problems.push(`third-party or absolute resource: ${url}`);
        continue;
      }
      const content = resolve(url);
      if (content) total += gzipSize(content);
      else problems.push(`missing resource: ${url}`);
    }
    return total;
  };

  const inlineJs = [
    ...html.matchAll(/<script\b(?![^>]*\ssrc=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/gi),
  ]
    .map((match) => match[1] ?? '')
    .join('');
  const js = weigh(assets.js) + (inlineJs ? gzipSize(inlineJs) : 0);
  const css = weigh(assets.css);
  const images = assets.css.flatMap((href) => {
    const content = resolve(href);
    return content ? findCssAssets(new TextDecoder().decode(content), href) : [];
  });
  const other = weigh([...assets.other, ...images]);
  if (js > LIMITS.jsGzip) problems.push(`JavaScript is ${js} B gzip, maximum ${LIMITS.jsGzip} B`);
  if (css > LIMITS.cssGzip) problems.push(`CSS is ${css} B gzip, maximum ${LIMITS.cssGzip} B`);
  if (new Set(assets.css).size > 1) problems.push('more than one stylesheet');

  const total = gzipSize(html) + js + css + other;
  if (total > LIMITS.firstVisitGzip) {
    problems.push(`first visit is ${total} B gzip, maximum ${LIMITS.firstVisitGzip} B`);
  }
  return problems;
}

/** Fonts and raster images are forbidden, wherever they are. */
export const isForbiddenFile = (path: string): boolean => RASTER.test(path) || FONT.test(path);
