import { compareParsedPremieres, parsePremiere } from '../data/premiereSort';
import type { PersonSeriesCredit } from '../types/person';

export type CreditSortInput = {
  credit: PersonSeriesCredit;
  premiered?: string | null;
};

export function extractPremieredYear(premiered?: string | null): string | null {
  return parsePremiere(premiered)?.yearText ?? null;
}

export function sortPersonCredits(entries: ReadonlyArray<CreditSortInput>): PersonSeriesCredit[] {
  return [...entries]
    .map((entry) => ({ credit: entry.credit, parsed: parsePremiere(entry.premiered) }))
    .sort((left, right) => compareParsedPremieres(left.parsed, right.parsed))
    .map((item) => item.credit);
}
