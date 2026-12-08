import type { ListMembershipRepository } from '../data/listMembershipRepository';
import type { TvmazeClient } from '../data/tvmazeClient';
import type { WatchedEpisodeRepository } from '../data/watchedEpisodeRepository';
import type { StoredWatchlistRow, WatchlistRepository } from '../data/watchlistRepository';
import { AppError } from '../types/error';
import type { Locale } from '../types/locale';
import type { TvmazeShow } from '../types/tvmaze';
import type { CreateStoredWatchStreamingInput } from '../types/watchStreaming';
import type { SeriesTrackingState, WatchStatus } from '../types/watchlist';
import { resolveLocalizedAka } from './akaResolver';
import { buildTrackingState } from './seriesMapper';
import { computeSyncedStatus } from './watchlistMapper';
import type { WatchStreamingService } from './watchStreamingService';

export type CommitSeriesListsInput = {
  userId: string;
  seriesId: number;
  customListIds: string[];
  locale: Locale;
  existingRow: StoredWatchlistRow | null;
  targetStatus: WatchStatus | null;
  watchStreaming?: unknown;
};

type CommitDeps = {
  membershipRepo: ListMembershipRepository;
  watchlistRepo: WatchlistRepository;
  watchedEpisodeRepo: WatchedEpisodeRepository;
  tvmaze: TvmazeClient;
  watchStreamingService?: WatchStreamingService;
};

function toUpsertPayload(input: {
  userId: string; show: TvmazeShow; status: WatchStatus; localizedNamePtBr: string | null; totalEpisodes: number;
}) {
  return {
    userId: input.userId, seriesId: input.show.id, name: input.show.name, localizedNamePtBr: input.localizedNamePtBr,
    imageUrl: input.show.image?.medium ?? input.show.image?.original ?? null,
    status: input.status, genres: input.show.genres ?? [],
    rating: input.show.rating?.average ?? null, totalEpisodes: input.totalEpisodes, tvmazeUrl: input.show.url,
  };
}

async function prepareAtomicWatchStreaming(
  deps: CommitDeps,
  input: CommitSeriesListsInput,
): Promise<CreateStoredWatchStreamingInput | null> {
  if (input.watchStreaming === undefined) return null;
  if (!input.targetStatus) throw new AppError('VALIDATION_ERROR', 'watchStreamings.seriesNotTracked');
  if (!deps.watchStreamingService) return null;
  return deps.watchStreamingService.prepareAtomicCreate({ userId: input.userId, seriesId: input.seriesId, payload: input.watchStreaming });
}

export async function commitSeriesLists(deps: CommitDeps, input: CommitSeriesListsInput): Promise<SeriesTrackingState> {
  const preparedStreaming = await prepareAtomicWatchStreaming(deps, input);
  if (!input.targetStatus) {
    await deps.membershipRepo.runTransaction(async (dbClient) => {
      await deps.membershipRepo.replaceSeriesCustomLists({ userId: input.userId, seriesId: input.seriesId, listIds: [], dbClient });
      await deps.watchlistRepo.deleteBySeriesId(input.userId, input.seriesId, dbClient);
    });
    return buildTrackingState([], new Set(), null);
  }
  const show = await deps.tvmaze.getShowWithEmbeds(input.seriesId);
  if (!show) throw new AppError('NOT_FOUND', 'series.notFound');
  const episodes = show._embedded?.episodes ?? [];
  const watchedIds = new Set((await deps.watchedEpisodeRepo.listBySeriesId(input.userId, input.seriesId)).map((row) => row.episodeId));
  const syncedStatus = input.existingRow ? input.targetStatus : computeSyncedStatus(input.targetStatus, watchedIds.size, episodes.length);
  const localizedNamePtBr = input.existingRow?.localizedNamePtBr ?? (input.locale === 'pt-BR'
    ? resolveLocalizedAka(await deps.tvmaze.getShowAkas(input.seriesId).catch(() => []), 'pt-BR')
    : null);
  await deps.membershipRepo.runTransaction(async (dbClient) => {
    await deps.watchlistRepo.upsert(toUpsertPayload({ userId: input.userId, show, status: syncedStatus, localizedNamePtBr, totalEpisodes: episodes.length }), dbClient);
    await deps.membershipRepo.replaceSeriesCustomLists({ userId: input.userId, seriesId: input.seriesId, listIds: input.customListIds, dbClient });
    if (preparedStreaming && deps.watchStreamingService) await deps.watchStreamingService.createInTransaction(preparedStreaming, dbClient);
  });
  return buildTrackingState(episodes, watchedIds, syncedStatus);
}
