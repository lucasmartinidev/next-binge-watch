import type { TranslationKey } from '@/i18n/en';
import type { StreamingService } from '@/types/streamingService';
import type {
  CreateWatchStreamingInput,
  WatchStreamingFilter,
  WatchStreamingServiceSummary,
} from '@/types/watchStreaming';
import type { WatchStatus, WatchlistItem } from '@/types/watchlist';

export type WatchStreamingFormDraft = {
  streamingServiceId: string;
  watchStatus: WatchStatus;
  startedAt: string;
  finishedAt: string;
};

export function getLocalTodayCalendarDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function groupCatalogServicesBySubscription(
  services: StreamingService[],
  activeServiceIds: string[],
): { subscribed: StreamingService[]; other: StreamingService[] } {
  const subscribedSet = new Set(activeServiceIds);
  const subscribed: StreamingService[] = [];
  const other: StreamingService[] = [];
  for (const service of services) {
    if (subscribedSet.has(service.id)) subscribed.push(service);
    else other.push(service);
  }
  return { subscribed, other };
}

export function validateWatchStreamingForm(
  draft: WatchStreamingFormDraft,
  today = getLocalTodayCalendarDate(),
): TranslationKey | null {
  if (!draft.streamingServiceId) return 'watchStreamingsErrorServiceRequired';
  if (draft.watchStatus !== 'watched' && draft.finishedAt) return 'watchStreamingsErrorFinishedNotAllowed';
  if (draft.watchStatus === 'want_to_watch') return null;
  if (!draft.startedAt) return 'watchStreamingsErrorStartedRequired';
  if (draft.startedAt > today) return 'watchStreamingsErrorFutureStarted';
  if (draft.watchStatus === 'watching') return null;
  if (!draft.finishedAt) return 'watchStreamingsErrorFinishedRequired';
  if (draft.finishedAt > today) return 'watchStreamingsErrorFutureFinished';
  if (draft.finishedAt < draft.startedAt) return 'watchStreamingsErrorFinishedBeforeStarted';
  return null;
}

export function buildWatchStreamingPayload(draft: WatchStreamingFormDraft): CreateWatchStreamingInput {
  return {
    streamingServiceId: draft.streamingServiceId,
    watchStatus: draft.watchStatus,
    startedAt: draft.startedAt || null,
    finishedAt: draft.watchStatus === 'watched' ? draft.finishedAt || null : null,
  };
}

export function matchesWatchStreamingFilter(item: WatchlistItem, filter: WatchStreamingFilter): boolean {
  const entries = item.watchStreamings ?? [];
  if (filter === 'all') return true;
  if (filter === 'unlinked') return entries.length === 0;
  if (filter === 'subscribed') return entries.some((entry) => entry.isSubscribed);
  const targetId = filter.startsWith('service:') ? filter.slice('service:'.length) : filter;
  return entries.some((entry) => entry.streamingServiceId === targetId);
}

export function filterWatchlistByStreaming(
  items: WatchlistItem[],
  filter: WatchStreamingFilter,
): WatchlistItem[] {
  return items.filter((item) => matchesWatchStreamingFilter(item, filter));
}

export function collectFilterServiceOptions(
  items: WatchlistItem[],
  catalogServices: StreamingService[],
): WatchStreamingServiceSummary[] {
  const byId = new Map<string, WatchStreamingServiceSummary>();
  for (const service of catalogServices) byId.set(service.id, service);
  for (const item of items) {
    for (const entry of item.watchStreamings ?? []) {
      if (!byId.has(entry.streamingServiceId)) byId.set(entry.streamingServiceId, entry.service);
    }
  }
  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
}
