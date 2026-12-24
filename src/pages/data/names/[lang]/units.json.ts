import type { APIRoute } from 'astro';
import { units } from '../../../../data/units';
import { usualValues } from '../../../../data/units/pages';
import { sourceText } from '../../../../lib/convert';
import { unitLabel } from '../../../../lib/labels';
import { unitsOf } from '../../../../lib/names';
import { forEachLocale, pageContext } from '../../../../lib/page';

export const getStaticPaths = () => forEachLocale([{ params: {} }]);

/** Full lists of units, fetched when someone opens a drop-down list. */
export const GET: APIRoute = ({ params }) => {
  const page = pageContext(params.lang ?? '', '');
  return Response.json(
    Object.fromEntries(
      [...Object.keys(units), 'wind-force'].map((category) => [
        category,
        unitsOf(category).map((id) => [
          id,
          unitLabel(page, id),
          page.symbol(id),
          usualValues(id).map((value) => sourceText({ category, value, from: id }, page.style)),
        ]),
      ]),
    ),
  );
};
