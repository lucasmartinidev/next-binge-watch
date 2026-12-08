import type { ListMembershipRepository } from '../data/listMembershipRepository';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { WatchedEpisodeRepository } from '../data/watchedEpisodeRepository';
import type { PersonListItem } from '../types/list';
import type { Locale } from '../types/locale';
import type { WatchlistItem } from '../types/watchlist';
import type { ListMembershipService } from './listMembershipService';
import { hydrateWatchlistRows } from './watchlistHydrator';

type DetailDeps = {
  membershipRepo: ListMembershipRepository;
  watchedEpisodeRepo: WatchedEpisodeRepository;
  tvmaze: TvmazeClient;
  membershipService: ListMembershipService;
};

export async function loadCustomSeriesItems(
  deps: DetailDeps,
  input: { userId: string; listId: string; locale: Locale },
): Promise<WatchlistItem[]> {
  const [rows, counts] = await Promise.all([
    deps.membershipRepo.listSeriesByCustomListId(input.userId, input.listId),
    deps.watchedEpisodeRepo.listAllCounts(input.userId),
  ]);
  return hydrateWatchlistRows(
    {
      tvmaze: deps.tvmaze,
      watchedEpisodeRepo: deps.watchedEpisodeRepo,
      membershipService: deps.membershipService,
      watchStreamingService: deps.membershipService.getWatchStreamingService(),
    },
    rows,
    { userId: input.userId, locale: input.locale, counts },
  );
}

export async function loadCustomPeopleItems(
  deps: Pick<DetailDeps, 'membershipRepo' | 'membershipService'>,
  input: { userId: string; listId: string },
): Promise<PersonListItem[]> {
  const rows = await deps.membershipRepo.listPeopleByCustomListId(input.userId, input.listId);
  const badgesMap = await deps.membershipService.getPersonBadgesMap(input.userId, rows.map((r) => r.personId));
  return rows.map((row) => ({
    personId: row.personId,
    name: row.name,
    imageUrl: row.imageUrl,
    country: row.country,
    tvmazeUrl: row.tvmazeUrl,
    addedAt: row.addedAt,
    lists: badgesMap.get(row.personId) ?? [],
  }));
}
