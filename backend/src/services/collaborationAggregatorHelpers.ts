import type {
  CollaborationContributor,
  CollaborationCreditEntry,
  CollaborationPersonSummary,
  CollaborationSeriesItem,
} from '../types/collaboration';
import type { TvmazeShow } from '../types/tvmaze';

export type ContributorAccumulator = {
  personId: number;
  personName: string;
  imageUrl: string | null;
  credits: CollaborationCreditEntry[];
  seenKeys: Set<string>;
};

export type SeriesAccumulator = {
  series: Omit<CollaborationSeriesItem, 'matchCount' | 'totalSelected' | 'isFullMatch' | 'contributors'>;
  contributors: Map<number, ContributorAccumulator>;
};

export function toSeriesBase(show: TvmazeShow): SeriesAccumulator['series'] {
  return {
    seriesId: show.id,
    seriesName: show.name,
    imageUrl: show.image?.medium ?? show.image?.original ?? null,
    premieredYear: show.premiered ? show.premiered.slice(0, 4) : null,
    rating: show.rating?.average ?? null,
    genres: show.genres ?? [],
    tvmazeUrl: show.url,
    lists: [],
  };
}

export function compareCollaborations(first: CollaborationSeriesItem, second: CollaborationSeriesItem): number {
  if (second.matchCount !== first.matchCount) return second.matchCount - first.matchCount;
  if (first.rating !== null && second.rating !== null && second.rating !== first.rating) return second.rating - first.rating;
  if (first.rating === null && second.rating !== null) return 1;
  if (first.rating !== null && second.rating === null) return -1;
  const nameOrder = first.seriesName.localeCompare(second.seriesName);
  return nameOrder !== 0 ? nameOrder : first.seriesId - second.seriesId;
}

export function toCollaborationItem(
  entry: SeriesAccumulator,
  selectedPeople: CollaborationPersonSummary[],
): CollaborationSeriesItem {
  const contributors: CollaborationContributor[] = selectedPeople
    .map((person) => entry.contributors.get(person.id))
    .filter((item): item is ContributorAccumulator => item !== undefined)
    .map(({ personId, personName, imageUrl, credits }) => ({ personId, personName, imageUrl, credits }));
  const matchCount = contributors.length;
  return {
    ...entry.series,
    matchCount,
    totalSelected: selectedPeople.length,
    isFullMatch: matchCount === selectedPeople.length,
    contributors,
  };
}
