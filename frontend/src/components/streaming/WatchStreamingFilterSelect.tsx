import { useEffect, useId, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { listActiveStreamingServices } from '@/services/streamingServiceApi';
import type { StreamingService } from '@/types/streamingService';
import type { WatchStreamingFilter } from '@/types/watchStreaming';
import type { WatchlistItem } from '@/types/watchlist';
import { collectFilterServiceOptions } from './watchStreamingUtils';

type WatchStreamingFilterSelectProps = {
  value: WatchStreamingFilter;
  items: WatchlistItem[];
  onChange: (value: WatchStreamingFilter) => void;
};

export function WatchStreamingFilterSelect({ value, items, onChange }: WatchStreamingFilterSelectProps) {
  const { locale, t } = useI18n();
  const selectId = useId();
  const [catalogServices, setCatalogServices] = useState<StreamingService[]>([]);
  useEffect(() => {
    let active = true;
    listActiveStreamingServices(locale)
      .then((rows) => { if (active) setCatalogServices(rows); })
      .catch(() => {});
    return () => { active = false; };
  }, [locale]);
  const serviceOptions = collectFilterServiceOptions(items, catalogServices);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={selectId} className="text-xs font-semibold text-ds-muted">{t('watchStreamingsFilterLabel')}</label>
      <select id={selectId} value={value} onChange={(e) => onChange(e.target.value as WatchStreamingFilter)} className="min-h-[38px] w-full rounded-control border border-ds-border bg-ds-elevated px-3 py-1.5 text-xs font-medium text-ds-text focus-visible:border-ds-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent sm:w-auto">
        <option value="all">{t('watchStreamingsFilterAll')}</option>
        <option value="subscribed">{t('watchStreamingsFilterSubscribed')}</option>
        <option value="unlinked">{t('watchStreamingsFilterUnlinked')}</option>
        {serviceOptions.map((service) => (
          <option key={service.id} value={`service:${service.id}`}>
            {service.isActive ? service.name : `${service.name} (${t('watchStreamingsCatalogInactiveBadge')})`}
          </option>
        ))}
      </select>
    </div>
  );
}
