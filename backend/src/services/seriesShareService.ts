import { logger } from '../config/logger';
import type { FriendshipStore } from '../data/friendshipRepository';
import type { SeriesShareStore } from '../data/seriesShareRepository';
import type { TvmazeClient } from '../data/tvmazeClient';
import { AppError } from '../types/error';
import type { Locale } from '../types/locale';
import type {
  CreateSeriesShareResult, SeriesShareInboxResponse, SeriesShareSnapshot, SeriesShareSummary,
} from '../types/seriesShare';
import { validateCreateSeriesShareBody, validateShareIdParam } from './seriesShareValidation';

export type SeriesShareServiceDeps = {
  store: SeriesShareStore;
  friendshipStore: Pick<FriendshipStore, 'listFriends'>;
  tvmaze: Pick<TvmazeClient, 'getShowWithEmbeds'>;
};

export class SeriesShareService {
  constructor(private readonly deps: SeriesShareServiceDeps) {}

  async shareSeries(senderUserId: string, body: unknown, _locale: Locale): Promise<CreateSeriesShareResult> {
    const input = validateCreateSeriesShareBody(body);
    const friendIds = new Set((await this.deps.friendshipStore.listFriends(senderUserId)).map((f) => f.userId));
    if (input.recipientUserIds.some((id) => !friendIds.has(id))) {
      throw new AppError('VALIDATION_ERROR', 'seriesShares.recipientMustBeFriend');
    }
    const show = await this.deps.tvmaze.getShowWithEmbeds(input.seriesId);
    if (!show) throw new AppError('NOT_FOUND', 'series.notFound');
    const series: SeriesShareSnapshot = {
      id: show.id,
      name: show.name,
      localizedName: null,
      imageUrl: show.image?.medium ?? show.image?.original ?? null,
      genres: show.genres ?? [],
      rating: show.rating?.average ?? null,
      tvmazeUrl: show.url,
    };
    const deliveredCount = await this.deps.store.upsertActiveShares({
      senderUserId, recipientUserIds: input.recipientUserIds, series, note: input.note ?? null,
    });
    logger.info('Series shared with friends', { senderUserId, seriesId: input.seriesId, recipientCount: deliveredCount });
    return { deliveredCount };
  }

  async getSummary(recipientUserId: string): Promise<SeriesShareSummary> {
    return this.deps.store.getUnreadSummary(recipientUserId);
  }

  async listInbox(recipientUserId: string): Promise<SeriesShareInboxResponse> {
    const items = await this.deps.store.listActiveInbox(recipientUserId);
    return { items, unreadCount: items.filter((item) => !item.isRead).length };
  }

  async markAsRead(recipientUserId: string, rawShareId: string): Promise<void> {
    const shareId = validateShareIdParam(rawShareId);
    if (!(await this.deps.store.markAsRead(recipientUserId, shareId))) {
      throw new AppError('NOT_FOUND', 'seriesShares.notFound');
    }
  }

  async markAllAsRead(recipientUserId: string): Promise<{ updatedCount: number }> {
    return { updatedCount: await this.deps.store.markAllAsRead(recipientUserId) };
  }

  async dismissShare(recipientUserId: string, rawShareId: string): Promise<void> {
    const shareId = validateShareIdParam(rawShareId);
    if (!(await this.deps.store.dismissShare(recipientUserId, shareId))) {
      throw new AppError('NOT_FOUND', 'seriesShares.notFound');
    }
  }
}
