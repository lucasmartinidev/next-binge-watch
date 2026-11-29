import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { useI18n } from '@/hooks/useI18n';
import type { CollaborationListFilter, CollaborationSeriesItem } from '@/types/collaboration';
import { CollaborationFilterBar } from './CollaborationFilterBar';
import { CollaborationResultCard } from './CollaborationResultCard';

export type CollaborationResultsSectionProps = {
  items: CollaborationSeriesItem[];
  totalCount: number;
  partialData: boolean;
  hasSearched: boolean;
  loading: boolean;
  error: string | null;
  listFilter: CollaborationListFilter;
  filterCounts: { all: number; notInLists: number; inLists: number };
  onFilterChange: (filter: CollaborationListFilter) => void;
  onRetry: () => void;
  onManageLists: (item: CollaborationSeriesItem) => void;
};

function PartialWarningBanner({ visible }: { visible: boolean }) {
  const { t } = useI18n();
  if (!visible) return null;
  return (
    <p role="status" className="rounded-control border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-200 backdrop-blur-md">
      {t('collaborationsPartialWarning')}
    </p>
  );
}

function MatchGroupGrid({ heading, items, onManageLists }: { heading: string; items: CollaborationSeriesItem[]; onManageLists: (item: CollaborationSeriesItem) => void }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-ds-text">{heading}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => <CollaborationResultCard key={item.seriesId} item={item} onManageLists={onManageLists} />)}
      </div>
    </section>
  );
}

function GroupedResultsBody({ items, onManageLists }: { items: CollaborationSeriesItem[]; onManageLists: (item: CollaborationSeriesItem) => void }) {
  const { t } = useI18n();
  if (items.length === 0) {
    return <EmptyState title={t('collaborationsFilterEmptyTitle')} description={t('collaborationsFilterEmptyBody')} />;
  }
  const fullMatches = items.filter((item) => item.isFullMatch);
  const partialMatches = items.filter((item) => !item.isFullMatch);
  const totalSelected = items[0]?.totalSelected ?? 2;
  return (
    <div className="space-y-6">
      <MatchGroupGrid heading={t('collaborationsFullMatchesHeading').replace('{total}', String(totalSelected))} items={fullMatches} onManageLists={onManageLists} />
      <MatchGroupGrid heading={t('collaborationsPartialMatchesHeading')} items={partialMatches} onManageLists={onManageLists} />
    </div>
  );
}

export function CollaborationResultsSection(props: CollaborationResultsSectionProps) {
  const { t } = useI18n();
  if (props.loading) return <LoadingState />;
  if (props.error) return <ErrorState message={props.error} onRetry={props.onRetry} />;
  if (!props.hasSearched) return null;
  if (props.totalCount === 0) {
    return (
      <div className="space-y-4">
        <PartialWarningBanner visible={props.partialData} />
        <EmptyState title={t('collaborationsEmptyTitle')} description={t('collaborationsEmptyBody')} />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <PartialWarningBanner visible={props.partialData} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-ds-muted">{t('collaborationsResultsCount').replace('{count}', String(props.totalCount))}</p>
        <CollaborationFilterBar activeFilter={props.listFilter} counts={props.filterCounts} onChange={props.onFilterChange} />
      </div>
      <GroupedResultsBody items={props.items} onManageLists={props.onManageLists} />
    </div>
  );
}
