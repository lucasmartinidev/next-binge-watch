import type { SearchResultItem } from '../types/search';
import type { TvmazePersonSearchResult, TvmazeShowSearchResult } from '../types/tvmaze';

const PREMIERED_YEAR_LENGTH = 4;

export type ScoredSearchResult = { score: number; item: SearchResultItem };

export function mapShowResult(entry: TvmazeShowSearchResult, akaBySeriesId: Map<number, string>): ScoredSearchResult {
  const { show } = entry;
  const premieredYear = show.premiered ? show.premiered.slice(0, PREMIERED_YEAR_LENGTH) : null;
  const parts = [show.type, premieredYear].filter(Boolean);
  return {
    score: entry.score,
    item: {
      id: show.id, contentType: 'series', name: show.name,
      localizedName: akaBySeriesId.get(show.id) ?? null,
      imageUrl: show.image?.medium ?? show.image?.original ?? null,
      subtitle: parts.length > 0 ? parts.join(' · ') : null,
      status: show.status ?? null, rating: show.rating?.average ?? null,
      premieredYear, genres: show.genres ?? [], tvmazeUrl: show.url, lists: [],
    },
  };
}

export function mapPersonResult(entry: TvmazePersonSearchResult): ScoredSearchResult {
  const { person } = entry;
  return {
    score: entry.score,
    item: {
      id: person.id, contentType: 'person', name: person.name, localizedName: null,
      imageUrl: person.image?.medium ?? person.image?.original ?? null,
      subtitle: person.country?.name ?? null,
      status: null, rating: null, premieredYear: null, genres: [], tvmazeUrl: person.url, lists: [],
    },
  };
}
