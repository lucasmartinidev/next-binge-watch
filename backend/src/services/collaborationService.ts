import { logger } from '../config/logger';
import type { TvmazeClient } from '../data/tvmazeClient';
import type {
  CollaborationPeopleSuggestResponse,
  CollaborationPersonSuggestion,
  CollaborationPersonSummary,
  CollaborationSearchInput,
  CollaborationSearchResponse,
  CollaborationSuggestInput,
  PersonCreditsBundle,
} from '../types/collaboration';
import { AppError } from '../types/error';
import type { ListBadgeSummary } from '../types/list';
import type { TvmazeCastCredit, TvmazeCrewCredit, TvmazePerson } from '../types/tvmaze';
import { aggregateCollaborations } from './collaborationAggregator';
import type { ListMembershipService } from './listMembershipService';

type SafeCreditResult<T> = { items: T[]; error: unknown | null };

function toPersonSummary(person: TvmazePerson): CollaborationPersonSummary {
  return {
    id: person.id,
    name: person.name,
    imageUrl: person.image?.medium ?? person.image?.original ?? null,
    country: person.country?.name ?? null,
    tvmazeUrl: person.url,
  };
}

async function safeLoadCredit<T>(load: () => Promise<T[]>, personId: number, creditType: 'cast' | 'crew'): Promise<SafeCreditResult<T>> {
  try {
    return { items: await load(), error: null };
  } catch (error: unknown) {
    logger.warn('Failed to load collaboration person credits', { personId, creditType, error: String(error) });
    return { items: [], error };
  }
}

export class CollaborationService {
  constructor(private readonly tvmaze: TvmazeClient, private readonly membershipService: ListMembershipService) {}

  async suggestPeople(input: CollaborationSuggestInput): Promise<CollaborationPeopleSuggestResponse> {
    const raw = await this.tvmaze.searchPeople(input.query);
    const top = [...raw].sort((a, b) => b.score - a.score).slice(0, input.limit);
    const summaries = top.map((entry) => toPersonSummary(entry.person));
    const badgesMap = await this.membershipService.getPersonBadgesMap(input.userId, summaries.map((p) => p.id));
    const items: CollaborationPersonSuggestion[] = summaries.map((person) => ({ ...person, lists: badgesMap.get(person.id) ?? [] }));
    return { query: input.query, total: items.length, items };
  }

  async findCollaborations(input: CollaborationSearchInput): Promise<CollaborationSearchResponse> {
    const startMs = Date.now();
    const selectedPeople = await this.loadSelectedPeople(input.personIds);
    const { creditsByPersonId, failedPersonIds } = await this.loadAllCredits(input.personIds);
    const rawItems = aggregateCollaborations({ selectedPeople, creditsByPersonId });
    const badgesMap: Map<number, ListBadgeSummary[]> = await this.membershipService.getSeriesBadgesMap(
      input.userId, rawItems.map((item) => item.seriesId), input.locale,
    );
    const items = rawItems.map((item) => ({ ...item, lists: badgesMap.get(item.seriesId) ?? [] }));
    const partialData = failedPersonIds.length > 0;
    logger.info('Completed collaboration search', {
      userId: input.userId, selectedCount: selectedPeople.length, resultCount: items.length,
      partialData, failedCount: failedPersonIds.length, durationMs: Date.now() - startMs,
    });
    return { selectedPeople, total: items.length, items, partialData, failedPersonIds };
  }

  private async loadSelectedPeople(personIds: number[]): Promise<CollaborationPersonSummary[]> {
    const people = await Promise.all(personIds.map((id) => this.tvmaze.getPerson(id)));
    return people.map((person) => {
      if (!person) throw new AppError('NOT_FOUND', 'person.notFound');
      return toPersonSummary(person);
    });
  }

  private async loadAllCredits(personIds: number[]): Promise<{ creditsByPersonId: Map<number, PersonCreditsBundle>; failedPersonIds: number[] }> {
    const entries = await Promise.all(personIds.map(async (personId) => {
      const [cast, crew]: [SafeCreditResult<TvmazeCastCredit>, SafeCreditResult<TvmazeCrewCredit>] = await Promise.all([
        safeLoadCredit(() => this.tvmaze.getPersonCastCredits(personId), personId, 'cast'),
        safeLoadCredit(() => this.tvmaze.getPersonCrewCredits(personId), personId, 'crew'),
      ]);
      return { personId, cast, crew };
    }));
    const errors = entries.flatMap((e) => [e.cast.error, e.crew.error]).filter((err): err is unknown => err !== null);
    if (errors.length === personIds.length * 2) throw errors[0];
    const creditsByPersonId = new Map<number, PersonCreditsBundle>();
    const failedPersonIds: number[] = [];
    for (const entry of entries) {
      creditsByPersonId.set(entry.personId, { castCredits: entry.cast.items, crewCredits: entry.crew.items });
      if (entry.cast.error !== null || entry.crew.error !== null) failedPersonIds.push(entry.personId);
    }
    return { creditsByPersonId, failedPersonIds };
  }
}
