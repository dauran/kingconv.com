import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/paths';

/** Pages that must stay out of search engines say so themselves: blocking them here would hide it. */
export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\nSitemap: ${absoluteUrl('sitemap.xml')}\n`);
