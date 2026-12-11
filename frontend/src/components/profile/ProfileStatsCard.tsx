import { BarChart3 } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import type { ProfileVisibility, UserProfileStats } from '@/types/userProfile';
import { ProfileVisibilityBadge } from './ProfileVisibilityBadge';

type ProfileStatsCardProps = {
  stats: UserProfileStats;
  visibility?: ProfileVisibility;
};

export function ProfileStatsCard({ stats, visibility }: ProfileStatsCardProps) {
  const { t } = useI18n();
  const items = [
    { label: t('profileStatTotalSeries'), value: stats.totalSeries },
    { label: t('profileStatWantToWatch'), value: stats.wantToWatch },
    { label: t('profileStatWatching'), value: stats.watching },
    { label: t('profileStatWatched'), value: stats.watched },
    { label: t('profileStatWatchedEpisodes'), value: stats.watchedEpisodes },
  ];
  return (
    <section aria-labelledby="profile-stats-heading" className="rounded-panel border border-ds-border bg-ds-surface/85 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="profile-stats-heading" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text">
          <BarChart3 className="h-5 w-5 text-ds-accent" aria-hidden="true" />
          <span>{t('profileStatsHeading')}</span>
        </h2>
        {visibility ? <ProfileVisibilityBadge visibility={visibility} /> : null}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <div key={item.label} className="rounded-control border border-ds-border/80 bg-ds-elevated/70 p-3">
            <p className="text-xs font-medium text-ds-muted">{item.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-ds-text">{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
