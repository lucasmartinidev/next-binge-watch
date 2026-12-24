import type { TranslationKey } from '@/i18n/en';
import type { Locale } from '@/types/locale';
import type { FurthestEpisodeMilestone, SentSeriesRecommendationItem } from '@/types/seriesShareContext';
import type { WatchStatus } from '@/types/watchlist';

type Translator = (key: TranslationKey) => string;

export function formatEpisodeMilestone(milestone: FurthestEpisodeMilestone, t: Translator): string {
  const padded = String(milestone.number).padStart(2, '0');
  return t('seriesRecsMilestone')
    .replace('{season}', String(milestone.season))
    .replace('{episode}', padded);
}

export function formatWatchStatusLabel(
  status: WatchStatus | 'not_in_watchlist' | null,
  t: Translator,
): string {
  if (status === 'want_to_watch') return t('statusWantToWatch');
  if (status === 'watching') return t('statusWatching');
  if (status === 'watched') return t('statusWatched');
  return t('seriesRecsNotInWatchlist');
}

export function formatShortDate(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleDateString(locale === 'pt-BR' ? 'pt-BR' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatFriendName(name: string | null, username: string): string {
  return name && name.trim().length > 0 ? name : `@${username}`;
}

export function getProgressSummaryText(item: SentSeriesRecommendationItem, t: Translator): string {
  const parts = [
    formatWatchStatusLabel(item.watchStatus, t),
    `${item.progressPercent ?? 0}%`,
    t('seriesRecsEpisodesCount')
      .replace('{watched}', String(item.watchedEpisodes ?? 0))
      .replace('{total}', String(item.totalEpisodes ?? 0)),
  ];
  if (item.furthestWatchedEpisode) {
    parts.push(formatEpisodeMilestone(item.furthestWatchedEpisode, t));
  }
  return parts.join(' · ');
}
