import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/paths';
import { sitemapIndex } from '../lib/site-map';

export const GET: APIRoute = () =>
  new Response(sitemapIndex(absoluteUrl), { headers: { 'Content-Type': 'application/xml' } });
