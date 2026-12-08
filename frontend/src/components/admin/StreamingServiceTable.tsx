import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';
import { STREAMING_TABLE_COLUMNS, StreamingServiceRow } from './StreamingServiceRow';

type StreamingServiceTableProps = {
  services: StreamingService[];
  busyId: string | null;
  onEdit: (service: StreamingService) => void;
  onToggleActive: (serviceId: string, nextActive: boolean) => void;
  onRequestDelete: (service: StreamingService) => void;
};

function TableColumnHeaders() {
  const { t } = useI18n();
  return (
    <div aria-hidden="true" data-testid="streaming-table-header" className={`hidden md:grid ${STREAMING_TABLE_COLUMNS} px-4 text-xs font-semibold uppercase tracking-wider text-ds-muted`}>
      <span>{t('adminStreamingColLogo')}</span>
      <span>{t('adminStreamingColName')}</span>
      <span>{t('adminStreamingColWebsite')}</span>
      <span>{t('adminStreamingColCountries')}</span>
      <span>{t('adminStreamingColStatus')}</span>
      <span className="text-right">{t('adminStreamingColActions')}</span>
    </div>
  );
}

export function StreamingServiceTable(props: StreamingServiceTableProps) {
  return (
    <div className="space-y-3">
      <TableColumnHeaders />
      <ul className="space-y-3">
        {props.services.map((service) => (
          <StreamingServiceRow key={service.id} service={service} busy={props.busyId === service.id} onEdit={props.onEdit} onToggleActive={props.onToggleActive} onRequestDelete={props.onRequestDelete} />
        ))}
      </ul>
    </div>
  );
}
