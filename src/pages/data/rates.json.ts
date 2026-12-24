import type { APIRoute } from 'astro';
import { currentRates } from '../../lib/rates/current';

/** Read by the pages when they load, and by the next build as the last published rates. */
export const GET: APIRoute = () => Response.json(currentRates);
