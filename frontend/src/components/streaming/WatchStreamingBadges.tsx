import { CheckCircle2 } from 'lucide-react';
import { StreamingServiceLogo } from '@/components/streaming/StreamingServiceLogo';
import { useI18n } from '@/hooks/useI18n';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';

export type WatchStreamingBadgesProps = {
  entries: SeriesWatchStreaming[];
  maxVisible?: number;
};

function WatchStreamingBadgeChip({ entry }: { entry: SeriesWatchStreaming }) {
  const { t } = useI18n();
  const baseClass = entry.isSubscribed
    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
    : 'border-ds-border bg-ds-elevated/80 text-ds-text';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-chip border px-2 py-0.5 text-xs ${baseClass}`}>
      <StreamingServiceLogo name={entry.service.name} logoUrl={entry.service.logoUrl} size="sm" />
      <span className="max-w-[9rem] truncate font-medium">{entry.service.name}</span>
      {entry.isSubscribed ? (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-300" title={t('watchStreamingsSubscribedBadge')}>
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          <span>{t('watchStreamingsSubscribedBadge')}</span>
        </span>
      ) : null}
    </span>
  );
}

export function WatchStreamingBadges({ entries, maxVisible = 2 }: WatchStreamingBadgesProps) {
  const { t } = useI18n();
  if (entries.length === 0) return null;
  const visible = entries.slice(0, maxVisible);
  const overflow = entries.length - visible.length;
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label={t('watchStreamingsSectionTitle')}>
      {visible.map((entry) => <WatchStreamingBadgeChip key={entry.id} entry={entry} />)}
      {overflow > 0 ? (
        <span className="inline-flex items-center rounded-chip border border-ds-border bg-ds-elevated px-2 py-0.5 text-xs font-semibold text-ds-muted">
          {`+${overflow}`}
        </span>
      ) : null}
    </div>
  );
}
