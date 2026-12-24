import { gzipSync } from 'node:zlib';
import type { APIRoute } from 'astro';
import { forEachLocale } from '../../lib/page';
import { absoluteUrl } from '../../lib/paths';
import { sitemap } from '../../lib/site-map';

export const getStaticPaths = () => forEachLocale([{ params: {} }]);

export const GET: APIRoute = ({ params }) =>
  new Response(new Uint8Array(gzipSync(sitemap(params.lang ?? '', absoluteUrl), { level: 9 })), {
    headers: { 'Content-Type': 'application/gzip' },
  });
