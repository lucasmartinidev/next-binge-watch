import { ExternalLink, Pencil, Power, Trash2 } from 'lucide-react';
import { StreamingServiceLogo } from '@/components/streaming/StreamingServiceLogo';
import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';

export const STREAMING_TABLE_COLUMNS =
  'gap-3 md:grid-cols-[44px_minmax(0,1fr)_minmax(0,1.25fr)_84px_76px_280px] md:items-center';

type StreamingServiceRowProps = {
  service: StreamingService;
  busy: boolean;
  onEdit: (service: StreamingService) => void;
  onToggleActive: (serviceId: string, nextActive: boolean) => void;
  onRequestDelete: (service: StreamingService) => void;
};

function ServiceRowActions({ service, busy, onEdit, onToggleActive, onRequestDelete }: StreamingServiceRowProps) {
  const { t } = useI18n();
  const toggleText = service.isActive ? t('adminStreamingActionDeactivate') : t('adminStreamingActionReactivate');
  return (
    <div className="flex flex-wrap items-center gap-2 md:justify-end">
      <button type="button" disabled={busy} aria-label={`${t('adminStreamingActionEdit')} ${service.name}`} onClick={() => onEdit(service)} className="min-h-[38px] inline-flex items-center gap-1 rounded-control border border-ds-border px-2.5 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t('adminStreamingActionEdit')}</span>
      </button>
      <button type="button" disabled={busy} aria-label={`${toggleText} ${service.name}`} onClick={() => onToggleActive(service.id, !service.isActive)} className="min-h-[38px] inline-flex items-center gap-1 rounded-control border border-ds-border px-2.5 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <Power className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{toggleText}</span>
      </button>
      <button type="button" disabled={busy} aria-label={`${t('adminStreamingActionDelete')} ${service.name}`} onClick={() => onRequestDelete(service)} className="min-h-[38px] inline-flex items-center gap-1 rounded-control border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400">
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t('adminStreamingActionDelete')}</span>
      </button>
    </div>
  );
}

function ServiceCountryBadges({ countries }: { countries: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {countries.map((code) => (
        <span key={code} className="rounded bg-ds-elevated px-2 py-0.5 text-xs font-semibold text-ds-text border border-ds-border">{code}</span>
      ))}
    </div>
  );
}

export function StreamingServiceRow(props: StreamingServiceRowProps) {
  const { service, busy } = props;
  const { t } = useI18n();
  const statusCls = service.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300';
  return (
    <li className={`grid grid-cols-1 ${STREAMING_TABLE_COLUMNS} rounded-card border border-ds-border bg-ds-surface/80 p-4`}>
      <StreamingServiceLogo name={service.name} logoUrl={service.logoUrl} size="md" />
      <div className="min-w-0">
        <p className="font-semibold text-ds-text break-words [overflow-wrap:anywhere]">{service.name}</p>
      </div>
      <div className="min-w-0">
        <a href={service.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={`${t('adminStreamingOpenWebsite')} ${service.name}`} className="inline-flex max-w-full items-center gap-1 text-xs font-medium text-ds-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent rounded">
          <span className="truncate">{service.websiteUrl}</span>
          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      </div>
      <ServiceCountryBadges countries={service.countries} />
      <div>
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusCls}`}>{service.isActive ? t('adminStreamingStatusActive') : t('adminStreamingStatusInactive')}</span>
      </div>
      <ServiceRowActions service={service} busy={busy} onEdit={props.onEdit} onToggleActive={props.onToggleActive} onRequestDelete={props.onRequestDelete} />
    </li>
  );
}
