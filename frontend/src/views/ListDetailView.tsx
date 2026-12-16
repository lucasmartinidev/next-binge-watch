import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CollaborationSelectionBar } from '@/components/collaborations/CollaborationSelectionBar';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { ListDetailHeader } from '@/components/lists/ListDetailHeader';
import { ListFormModal } from '@/components/lists/ListFormModal';
import { ListShareModal } from '@/components/lists/ListShareModal';
import { PersonListCard } from '@/components/lists/PersonListCard';
import { WatchStreamingFilterSelect } from '@/components/streaming/WatchStreamingFilterSelect';
import { filterWatchlistByStreaming } from '@/components/streaming/watchStreamingUtils';
import { WatchlistCard } from '@/components/watchlist/WatchlistCard';
import { buildCollaborationsHandoffTarget, toCollaborationPersonSummary } from '@/hooks/collaborationNavigation';
import { useCollaborationSelection, type CollaborationSelectionState } from '@/hooks/useCollaborationSelection';
import { usePageGenreTheme } from '@/hooks/useGenreTheme';
import { useI18n } from '@/hooks/useI18n';
import { useListDetail } from '@/hooks/useListDetail';
import { deleteList } from '@/services/listService';
import { updateWatchStatus } from '@/services/watchlistService';
import type { UserListSummary } from '@/types/list';
import type { WatchStreamingFilter } from '@/types/watchStreaming';
import type { WatchStatus } from '@/types/watchlist';

type DetailItemsProps = {
  list: UserListSummary;
  seriesItems: ReturnType<typeof useListDetail>['seriesItems'];
  personItems: ReturnType<typeof useListDetail>['personItems'];
  isFilteredEmpty?: boolean;
  selection?: CollaborationSelectionState;
  onChangeStatus: (id: number, s: WatchStatus) => void;
  onRemove: (id: number) => void;
};

function DetailItemsList({ list, seriesItems, personItems, isFilteredEmpty = false, selection, onChangeStatus, onRemove }: DetailItemsProps) {
  const { t } = useI18n();
  const isEmpty = list.entityType === 'series' ? seriesItems.length === 0 : personItems.length === 0;
  if (isEmpty) {
    return <EmptyState title={t(isFilteredEmpty ? 'watchStreamingsFilterEmptyTitle' : 'listDetailEmptyTitle')} description={t(isFilteredEmpty ? 'watchStreamingsFilterEmptyBody' : 'listDetailEmptyBody')} />;
  }
  if (list.entityType === 'series') {
    return <ul className="space-y-3.5">{seriesItems.map((item) => <li key={item.seriesId}><WatchlistCard item={item} onChangeStatus={onChangeStatus} onRemove={onRemove} /></li>)}</ul>;
  }
  return (
    <ul className="space-y-3.5">
      {personItems.map((item) => (
        <li key={item.personId}>
          <PersonListCard
            item={item}
            onRemove={onRemove}
            isSelecting={selection?.isSelecting ?? false}
            isSelected={selection?.isSelected(item.personId) ?? false}
            onToggleSelect={() => selection?.togglePerson(toCollaborationPersonSummary({ id: item.personId, name: item.name, imageUrl: item.imageUrl, country: item.country, tvmazeUrl: item.tvmazeUrl }))}
          />
        </li>
      ))}
    </ul>
  );
}

export function ListDetailView() {
  const { listId = '' } = useParams();
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const detail = useListDetail(listId);
  const [editOpen, setEditOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [streamingFilter, setStreamingFilter] = useState<WatchStreamingFilter>('all');
  const isPersonList = detail.list?.entityType === 'person';
  const selection = useCollaborationSelection(isPersonList ? detail.personItems.length : 0, listId);
  usePageGenreTheme('default');
  if (detail.loading) return <LoadingState />;
  if (detail.error || !detail.list) return <ErrorState message={detail.error ?? t('genericError')} onRetry={detail.retry} />;
  const activeList = detail.list;
  const filteredSeries = isPersonList ? detail.seriesItems : filterWatchlistByStreaming(detail.seriesItems, streamingFilter);
  const handleStatus = async (seriesId: number, status: WatchStatus) => { await updateWatchStatus({ seriesId, status, locale }); detail.retry(); };
  const handleExplore = () => { const target = buildCollaborationsHandoffTarget(selection.selectedPeople); navigate(target.url, { state: target.state }); };
  return (
    <div className="space-y-6">
      <ListDetailHeader list={activeList} onEdit={() => setEditOpen(true)} onDelete={() => setDeleteOpen(true)} onShare={() => setShareOpen(true)} />
      {isPersonList ? <CollaborationSelectionBar selection={selection} onExplore={handleExplore} /> : <div className="flex justify-end"><WatchStreamingFilterSelect value={streamingFilter} items={detail.seriesItems} onChange={setStreamingFilter} /></div>}
      <DetailItemsList list={activeList} seriesItems={filteredSeries} personItems={detail.personItems} isFilteredEmpty={!isPersonList && streamingFilter !== 'all' && detail.seriesItems.length > 0 && filteredSeries.length === 0} selection={isPersonList ? selection : undefined} onChangeStatus={(id, s) => void handleStatus(id, s)} onRemove={(id) => void detail.removeItem(id)} />
      <ListFormModal isOpen={editOpen} mode={activeList.isSystem ? 'customize-primary' : 'edit'} initialList={activeList} onClose={() => setEditOpen(false)} onSubmit={async (payload) => { await detail.updateMeta(payload); }} />
      <ListShareModal isOpen={shareOpen} list={activeList} onClose={() => setShareOpen(false)} onSaved={() => detail.retry()} />
      <ConfirmDialog isOpen={deleteOpen} title={t('listDeleteConfirmTitle').replace('{name}', activeList.name)} description={t('listDeleteConfirmBody')} onCancel={() => setDeleteOpen(false)} onConfirm={() => { void deleteList(activeList.id, locale).then(() => navigate('/watchlist')); }} />
    </div>
  );
}
