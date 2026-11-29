import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { CollaborationResultsSection } from '@/components/collaborations/CollaborationResultsSection';
import { PersonSearchCombobox } from '@/components/collaborations/PersonSearchCombobox';
import { SelectedPeopleTray } from '@/components/collaborations/SelectedPeopleTray';
import { HudPanel } from '@/components/ds/HudPanel';
import { ListMembershipModal, type ListMembershipSavePayload } from '@/components/lists/ListMembershipModal';
import { useCollaborations } from '@/hooks/useCollaborations';
import { usePageGenreTheme } from '@/hooks/useGenreTheme';
import { useI18n } from '@/hooks/useI18n';
import { useLists } from '@/hooks/useLists';
import { updateSeriesLists } from '@/services/listService';
import type { CollaborationPersonSummary, CollaborationSeriesItem } from '@/types/collaboration';

type CollaborationsLocationState = { preselectedPerson?: CollaborationPersonSummary } | null;

function parsePersonIdParam(raw: string | null): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function CollaborationsPickerPanel({ collab }: { collab: ReturnType<typeof useCollaborations> }) {
  const { t } = useI18n();
  return (
    <HudPanel as="section" genreTheme="person" className="space-y-5 p-6 shadow-neon">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ds-text sm:text-3xl">{t('collaborationsTitle')}</h1>
        <p className="text-sm text-ds-muted">{t('collaborationsSubtitle')}</p>
      </div>
      {collab.hydrating ? <p role="status" className="text-xs text-ds-muted">{t('collaborationsHydratingPerson')}</p> : null}
      {collab.hydrationError ? <p role="alert" className="text-xs text-ds-danger">{collab.hydrationError}</p> : null}
      <PersonSearchCombobox selectedIds={collab.selectedPeople.map((p) => p.id)} isAtLimit={collab.isAtLimit} onSelectPerson={collab.addPerson} />
      <SelectedPeopleTray selectedPeople={collab.selectedPeople} canSearch={collab.canSearch} loading={collab.loading} onRemove={collab.removePerson} onClearAll={collab.clearPeople} onSearch={() => void collab.runSearch()} />
    </HudPanel>
  );
}

export function CollaborationsView() {
  const { locale, t } = useI18n();
  const [searchParams] = useSearchParams();
  const state = useLocation().state as CollaborationsLocationState;
  const collab = useCollaborations({ initialPersonId: parsePersonIdParam(searchParams.get('personId')), initialPerson: state?.preselectedPerson ?? null });
  const { lists } = useLists({ type: 'series' });
  const [editingSeries, setEditingSeries] = useState<CollaborationSeriesItem | null>(null);
  usePageGenreTheme('person');
  const handleSaveLists = async (payload: ListMembershipSavePayload) => {
    if (!editingSeries) return;
    const updated = await updateSeriesLists(editingSeries.seriesId, payload, locale);
    collab.updateSeriesBadges(editingSeries.seriesId, updated.lists);
  };
  const announcement = collab.hasSearched && !collab.loading ? t('collaborationsResultsCount').replace('{count}', String(collab.items.length)) : '';
  return (
    <div className="space-y-6">
      <CollaborationsPickerPanel collab={collab} />
      <div aria-live="polite" className="sr-only">{announcement}</div>
      <CollaborationResultsSection items={collab.filteredItems} totalCount={collab.items.length} partialData={collab.partialData} hasSearched={collab.hasSearched} loading={collab.loading} error={collab.error} listFilter={collab.listFilter} filterCounts={collab.filterCounts} onFilterChange={collab.setListFilter} onRetry={() => void collab.runSearch()} onManageLists={setEditingSeries} />
      <ListMembershipModal isOpen={Boolean(editingSeries)} entityType="series" entityTitle={editingSeries?.seriesName ?? ''} allLists={lists} currentListIds={(editingSeries?.lists ?? []).map((l) => l.id)} onClose={() => setEditingSeries(null)} onSave={handleSaveLists} />
    </div>
  );
}
