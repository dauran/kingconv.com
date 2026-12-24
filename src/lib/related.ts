import { currencies, directedCurrencyPairs, type Pair } from '../data/currencies';
import { type DirectedPair, directedPairs } from '../data/units/pages';

const COUNT = 4;

/** Other pairs of the category, those that share a unit first. The reverse pair is left out. */
export function relatedPairs({ category, from, to }: DirectedPair): DirectedPair[] {
  const score = (pair: DirectedPair): number =>
    Number(pair.from === from) * 3 + Number(pair.to === to) * 2 + Number(pair.to === from);
  return directedPairs
    .filter(
      (pair) =>
        pair.category === category &&
        !(pair.from === from && pair.to === to) &&
        !(pair.from === to && pair.to === from),
    )
    .map((pair, index) => ({ pair, index }))
    .sort((a, b) => score(b.pair) - score(a.pair) || a.index - b.index)
    .slice(0, COUNT)
    .map(({ pair }) => pair);
}

const rank = (code: string): number => currencies.indexOf(code);

/**
 * Two pairs with the same source and two with the same target. Neighbours in the audience ranking
 * come first: links are spread over all the pages instead of always pointing to the same ones.
 */
export function relatedCurrencyPairs(from: string, to: string): Pair[] {
  const nearest = (pairs: Pair[], side: 0 | 1, code: string): Pair[] =>
    pairs.sort(
      (a, b) => Math.abs(rank(a[side]) - rank(code)) - Math.abs(rank(b[side]) - rank(code)),
    );
  const sameSource = nearest(
    directedCurrencyPairs.filter(([a, b]) => a === from && b !== to),
    1,
    to,
  );
  const sameTarget = nearest(
    directedCurrencyPairs.filter(([a, b]) => b === to && a !== from),
    0,
    from,
  );
  const first = [...sameSource.slice(0, 2), ...sameTarget.slice(0, 2)];
  const rest = [...sameSource.slice(2), ...sameTarget.slice(2)];
  return [...first, ...rest].slice(0, COUNT);
}
