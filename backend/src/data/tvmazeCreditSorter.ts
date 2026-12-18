import type { TvmazeCastCredit, TvmazeCrewCredit } from '../types/tvmaze';
import { compareParsedPremieres, parsePremiere } from './premiereSort';

function sortByShowPremiere<T extends { _embedded?: { show?: { premiered?: string | null } } }>(
  credits: ReadonlyArray<T>,
): T[] {
  return [...credits]
    .map((credit) => ({ credit, parsed: parsePremiere(credit._embedded?.show?.premiered) }))
    .sort((left, right) => compareParsedPremieres(left.parsed, right.parsed))
    .map((entry) => entry.credit);
}

export function sortTvmazeCastCredits(credits: ReadonlyArray<TvmazeCastCredit>): TvmazeCastCredit[] {
  return sortByShowPremiere(credits);
}

export function sortTvmazeCrewCredits(credits: ReadonlyArray<TvmazeCrewCredit>): TvmazeCrewCredit[] {
  return sortByShowPremiere(credits);
}
