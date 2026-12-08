import { Search } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';
import type { StreamingServiceStatusFilter } from '@/types/streamingService';

type StreamingServiceFilterBarProps = {
  searchQuery: string;
  statusFilter: StreamingServiceStatusFilter;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: StreamingServiceStatusFilter) => void;
};

const STATUS_OPTIONS: Array<{ value: StreamingServiceStatusFilter; labelKey: TranslationKey }> = [
  { value: 'all', labelKey: 'adminStreamingFilterAll' },
  { value: 'active', labelKey: 'adminStreamingFilterActive' },
  { value: 'inactive', labelKey: 'adminStreamingFilterInactive' },
];

function StatusFilterButtons({ statusFilter, onStatusChange }: Pick<StreamingServiceFilterBarProps, 'statusFilter' | 'onStatusChange'>) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t('adminStreamingStatusFilterLabel')} className="flex flex-wrap gap-1.5">
      {STATUS_OPTIONS.map((option) => (
        <button key={option.value} type="button" aria-pressed={statusFilter === option.value} onClick={() => onStatusChange(option.value)} className={`min-h-[40px] rounded-control border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${statusFilter === option.value ? 'border-ds-accent bg-ds-accent text-ds-ink shadow-neon' : 'border-ds-border bg-ds-surface/80 text-ds-muted hover:text-ds-text'}`}>
          {t(option.labelKey)}
        </button>
      ))}
    </div>
  );
}

export function StreamingServiceFilterBar(props: StreamingServiceFilterBarProps) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex-1 sm:max-w-sm">
        <label htmlFor="streaming-service-search" className="sr-only">{t('adminStreamingSearchLabel')}</label>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ds-muted" aria-hidden="true" />
        <input id="streaming-service-search" type="search" value={props.searchQuery} placeholder={t('adminStreamingSearchPlaceholder')} onChange={(e) => props.onSearchChange(e.target.value)} className="min-h-[42px] w-full rounded-control border border-ds-border bg-ds-surface/90 pl-9 pr-3 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent" />
      </div>
      <StatusFilterButtons statusFilter={props.statusFilter} onStatusChange={props.onStatusChange} />
    </div>
  );
}
