import type { StreamingService } from '@/types/streamingService';
import type { WatchStreamingServiceSummary } from '@/types/watchStreaming';
import { useI18n } from '@/hooks/useI18n';
import { groupCatalogServicesBySubscription } from './watchStreamingUtils';

export type StreamingServiceSelectProps = {
  id: string;
  value: string;
  services: StreamingService[];
  activeServiceIds: string[];
  fallbackService?: WatchStreamingServiceSummary | null;
  disabled?: boolean;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  onChange: (serviceId: string) => void;
};

export function StreamingServiceSelect(props: StreamingServiceSelectProps) {
  const { t } = useI18n();
  const { id, value, services, activeServiceIds, fallbackService, disabled = false, ariaInvalid, ariaDescribedBy, onChange } = props;
  const grouped = groupCatalogServicesBySubscription(services, activeServiceIds);
  const showFallback = Boolean(fallbackService && !services.some((s) => s.id === fallbackService.id));
  return (
    <select id={id} value={value} disabled={disabled} aria-invalid={ariaInvalid} aria-describedby={ariaDescribedBy} onChange={(e) => onChange(e.target.value)} className="w-full rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none">
      <option value="">{t('watchStreamingsServicePlaceholder')}</option>
      {showFallback && fallbackService ? (
        <option value={fallbackService.id}>{`${fallbackService.name} (${t('watchStreamingsCatalogInactiveBadge')})`}</option>
      ) : null}
      {grouped.subscribed.length > 0 ? (
        <optgroup label={t('watchStreamingsGroupSubscribed')}>
          {grouped.subscribed.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </optgroup>
      ) : null}
      {grouped.other.length > 0 ? (
        <optgroup label={t('watchStreamingsGroupOther')}>
          {grouped.other.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </optgroup>
      ) : null}
    </select>
  );
}
