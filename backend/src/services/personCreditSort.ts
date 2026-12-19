import { compareParsedPremieres, parsePremiere } from '../data/premiereSort';
import type { ListBadgeSummary } from '../types/list';
import type { PersonSeriesCredit } from '../types/person';
import type { TvmazeCastCredit, TvmazeCrewCredit, TvmazeShow } from '../types/tvmaze';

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

function buildCredit(show: TvmazeShow, role: string, creditType: 'cast' | 'crew'): PersonSeriesCredit {
  return {
    seriesId: show.id, seriesName: show.name,
    imageUrl: show.image?.medium ?? show.image?.original ?? null,
    premieredYear: extractPremieredYear(show.premiered),
    role, creditType, lists: [],
  };
}

export function mapCastCredits(credits: TvmazeCastCredit[]): PersonSeriesCredit[] {
  const entries: CreditSortInput[] = [];
  for (const credit of credits) {
    const show = credit._embedded?.show;
    if (show) entries.push({ credit: buildCredit(show, credit._embedded?.character?.name ?? '', 'cast'), premiered: show.premiered });
  }
  return sortPersonCredits(entries);
}

export function mapCrewCredits(credits: TvmazeCrewCredit[]): PersonSeriesCredit[] {
  const entries: CreditSortInput[] = [];
  for (const credit of credits) {
    const show = credit._embedded?.show;
    if (show) entries.push({ credit: buildCredit(show, credit.type, 'crew'), premiered: show.premiered });
  }
  return sortPersonCredits(entries);
}

export function attachSeriesBadges(credits: PersonSeriesCredit[] | null, map: Map<number, ListBadgeSummary[]>): PersonSeriesCredit[] | null {
  return credits ? credits.map((credit) => ({ ...credit, lists: map.get(credit.seriesId) ?? [] })) : null;
}
