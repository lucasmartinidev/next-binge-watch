import type {
  AvailabilityStatus,
  AvailabilityViewer,
  SeriesStreamingAvailability,
  StoredSeriesAvailability,
} from '../types/seriesAvailability';

const STATUS_RANK: Record<AvailabilityStatus, number> = { current: 0, upcoming: 1, past: 2 };
const MAX_DATE_SENTINEL = '9999-99-99';

export function deriveAvailabilityStatus(
  entry: { availableFrom: string | null; availableTo: string | null },
  today: string,
): AvailabilityStatus {
  if (entry.availableFrom !== null && entry.availableFrom > today) return 'upcoming';
  if (entry.availableTo !== null && entry.availableTo < today) return 'past';
  return 'current';
}

export function canManageAvailability(createdByUserId: string | null, viewer?: AvailabilityViewer): boolean {
  if (!viewer) return false;
  if (viewer.role === 'ADMIN') return true;
  return createdByUserId !== null && createdByUserId === viewer.id;
}

export function presentSeriesAvailability(
  stored: StoredSeriesAvailability,
  ctx: { today: string; viewer?: AvailabilityViewer },
): SeriesStreamingAvailability {
  return {
    id: stored.id,
    seriesId: stored.seriesId,
    streamingServiceId: stored.streamingServiceId,
    service: stored.service,
    countryCode: stored.countryCode,
    availableFrom: stored.availableFrom,
    availableTo: stored.availableTo,
    dubbedLanguages: stored.dubbedLanguages,
    subtitleLanguages: stored.subtitleLanguages,
    subtitledOnly: stored.subtitledOnly,
    availabilityStatus: deriveAvailabilityStatus(stored, ctx.today),
    isSubscribed: ctx.viewer ? stored.isSubscribed : false,
    canManage: canManageAvailability(stored.createdByUserId, ctx.viewer),
    createdByUsername: stored.createdByUsername,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
  };
}

function compareWithinStatus(a: SeriesStreamingAvailability, b: SeriesStreamingAvailability): number {
  if (a.availabilityStatus === 'current') {
    if (a.isSubscribed !== b.isSubscribed) return a.isSubscribed ? -1 : 1;
    const toCompare = (a.availableTo ?? MAX_DATE_SENTINEL).localeCompare(b.availableTo ?? MAX_DATE_SENTINEL);
    if (toCompare !== 0) return toCompare;
  } else if (a.availabilityStatus === 'upcoming') {
    const fromCompare = (a.availableFrom ?? MAX_DATE_SENTINEL).localeCompare(b.availableFrom ?? MAX_DATE_SENTINEL);
    if (fromCompare !== 0) return fromCompare;
  } else {
    const pastCompare = (b.availableTo ?? '').localeCompare(a.availableTo ?? '');
    if (pastCompare !== 0) return pastCompare;
  }
  return a.service.name.localeCompare(b.service.name);
}

export function sortSeriesAvailability(entries: SeriesStreamingAvailability[]): SeriesStreamingAvailability[] {
  return [...entries].sort((a, b) => {
    const rankDiff = STATUS_RANK[a.availabilityStatus] - STATUS_RANK[b.availabilityStatus];
    return rankDiff !== 0 ? rankDiff : compareWithinStatus(a, b);
  });
}
