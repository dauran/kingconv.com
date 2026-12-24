import type { APIRoute } from 'astro';
import { currencies } from '../../../../data/currencies';
import { currencyLabel } from '../../../../lib/labels';
import { forEachLocale, pageContext } from '../../../../lib/page';

export const getStaticPaths = () => forEachLocale([{ params: {} }]);

/** Full list of currencies, fetched when someone opens a drop-down list. */
export const GET: APIRoute = ({ params }) => {
  const page = pageContext(params.lang ?? '', '');
  return Response.json({
    currency: currencies.toSorted().map((code) => [code, currencyLabel(page, code)]),
  });
};
