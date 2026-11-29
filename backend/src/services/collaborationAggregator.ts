import type {
  CollaborationCreditEntry,
  CollaborationPersonSummary,
  CollaborationSeriesItem,
  PersonCreditsBundle,
} from '../types/collaboration';
import type { TvmazeShow } from '../types/tvmaze';
import {
  compareCollaborations,
  toCollaborationItem,
  toSeriesBase,
  type SeriesAccumulator,
} from './collaborationAggregatorHelpers';
import { MIN_COLLABORATION_PEOPLE } from './collaborationValidation';

function addCreditToSeries(input: {
  seriesMap: Map<number, SeriesAccumulator>;
  person: CollaborationPersonSummary;
  show: TvmazeShow;
  credit: CollaborationCreditEntry;
}): void {
  const { seriesMap, person, show, credit } = input;
  let entry = seriesMap.get(show.id);
  if (!entry) {
    entry = { series: toSeriesBase(show), contributors: new Map() };
    seriesMap.set(show.id, entry);
  }
  let contributor = entry.contributors.get(person.id);
  if (!contributor) {
    contributor = { personId: person.id, personName: person.name, imageUrl: person.imageUrl, credits: [], seenKeys: new Set() };
    entry.contributors.set(person.id, contributor);
  }
  const dedupeKey = `${credit.creditType}:${credit.role.toLowerCase()}`;
  if (!contributor.seenKeys.has(dedupeKey)) {
    contributor.seenKeys.add(dedupeKey);
    contributor.credits.push(credit);
  }
}

function collectPersonCredits(
  seriesMap: Map<number, SeriesAccumulator>,
  person: CollaborationPersonSummary,
  bundle: PersonCreditsBundle | undefined,
): void {
  if (!bundle) return;
  for (const cast of bundle.castCredits) {
    const show = cast._embedded?.show;
    if (show) {
      addCreditToSeries({ seriesMap, person, show, credit: { creditType: 'cast', role: cast._embedded?.character?.name?.trim() ?? '' } });
    }
  }
  for (const crew of bundle.crewCredits) {
    const show = crew._embedded?.show;
    if (show) {
      addCreditToSeries({ seriesMap, person, show, credit: { creditType: 'crew', role: crew.type.trim() } });
    }
  }
}

export function aggregateCollaborations(input: {
  selectedPeople: CollaborationPersonSummary[];
  creditsByPersonId: Map<number, PersonCreditsBundle>;
}): CollaborationSeriesItem[] {
  const seriesMap = new Map<number, SeriesAccumulator>();
  for (const person of input.selectedPeople) {
    collectPersonCredits(seriesMap, person, input.creditsByPersonId.get(person.id));
  }
  const results: CollaborationSeriesItem[] = [];
  for (const entry of seriesMap.values()) {
    if (entry.contributors.size >= MIN_COLLABORATION_PEOPLE) {
      results.push(toCollaborationItem(entry, input.selectedPeople));
    }
  }
  return [...results].sort(compareCollaborations);
}
