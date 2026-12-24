import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CollaborationSelectionBar } from '@/components/collaborations/CollaborationSelectionBar';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { ListMembershipModal, type ListMembershipSavePayload } from '@/components/lists/ListMembershipModal';
import { CastGrid } from '@/components/series/CastGrid';
import { CrewGrid } from '@/components/series/CrewGrid';
import { SeasonEpisodeList } from '@/components/series/SeasonEpisodeList';
import { SeriesAvailabilitySection } from '@/components/series/SeriesAvailabilitySection';
import { SeriesHeader } from '@/components/series/SeriesHeader';
import { SeriesRecommendationsSection } from '@/components/series/SeriesRecommendationsSection';
import { SeriesWatchStreamingsSection } from '@/components/series/SeriesWatchStreamingsSection';
import { ShareSeriesModal } from '@/components/series/ShareSeriesModal';
import { buildCollaborationsHandoffTarget, countDistinctSeriesPeople } from '@/hooks/collaborationNavigation';
import { useCollaborationSelection } from '@/hooks/useCollaborationSelection';
import { usePageGenreTheme } from '@/hooks/useGenreTheme';
import { useI18n } from '@/hooks/useI18n';
import { useLists } from '@/hooks/useLists';
import { useRequireAuthAction } from '@/hooks/useRequireAuthAction';
import { useSeriesProfile } from '@/hooks/useSeriesProfile';
import { updateSeriesLists } from '@/services/listService';
import { resolveGenreTheme } from '@/styles/genreThemes';
import type { UserListSummary } from '@/types/list';
import type { SeriesProfile } from '@/types/series';
import type { SeriesStreamingAvailability } from '@/types/seriesAvailability';
import type { SentSeriesRecommendationItem } from '@/types/seriesShareContext';

const EMPTY_AVAILABILITY: SeriesStreamingAvailability[] = [];

type DialogsProps = {
  profile: SeriesProfile; lists: UserListSummary[]; manageOpen: boolean; untrackOpen: boolean; shareOpen: boolean;
  sharePrefill: { recipientIds: string[]; note: string } | null;
  onCloseManage: () => void; onCloseUntrack: () => void; onCloseShare: () => void;
  onShared: (count: number) => void; onSaveLists: (payload: ListMembershipSavePayload) => Promise<void>; onConfirmRemove: () => void;
};

function SeriesProfileDialogs(props: DialogsProps) {
  const { t } = useI18n();
  const { profile, lists, manageOpen, untrackOpen, shareOpen, sharePrefill, onCloseManage, onCloseUntrack, onCloseShare, onShared, onSaveLists, onConfirmRemove } = props;
  return (
    <>
      <ListMembershipModal isOpen={manageOpen} entityType="series" entityTitle={profile.localizedName ?? profile.name} allLists={lists} currentListIds={(profile.lists ?? []).map((l) => l.id)} onClose={onCloseManage} onSave={onSaveLists} />
      <ShareSeriesModal isOpen={shareOpen} series={{ id: profile.id, name: profile.localizedName ?? profile.name }} initialRecipientIds={sharePrefill?.recipientIds} initialNote={sharePrefill?.note} onClose={onCloseShare} onShared={onShared} />
      <ConfirmDialog isOpen={untrackOpen} title={t('listUntrackConfirmTitle')} description={t('listUntrackConfirmBody')} onCancel={onCloseUntrack} onConfirm={onConfirmRemove} />
    </>
  );
}

function SeriesProfileBanners({ partialData, shareToast }: { partialData?: boolean; shareToast: string | null }) {
  const { t } = useI18n();
  return (
    <>
      {partialData ? <p role="status" className="rounded-control border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-200 backdrop-blur-md">{t('seriesPartialWarning')}</p> : null}
      {shareToast ? <p role="status" className="rounded-control border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-200">{shareToast}</p> : null}
    </>
  );
}

export function SeriesProfileView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const { isAuthenticated, requireSignIn } = useRequireAuthAction();
  const { profile, loading, error, retry, setWatchStatus, remove, toggleEpisode, toggleSeason } = useSeriesProfile(Number(id));
  const [modals, setModals] = useState({ manage: false, untrack: false, share: false });
  const [sharePrefill, setSharePrefill] = useState<{ recipientIds: string[]; note: string } | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [sync, setSync] = useState({ streaming: 0, recs: 0 });
  const { lists } = useLists({ enabled: Boolean(profile) && isAuthenticated });
  const selection = useCollaborationSelection(profile ? countDistinctSeriesPeople(profile.cast, profile.crew) : 0, id ?? '');
  usePageGenreTheme(resolveGenreTheme(profile?.genres ?? []));
  if (loading) return <LoadingState />;
  if (error || !profile) return <ErrorState message={error ?? t('genericError')} onRetry={retry} />;
  const openShare = (prefill: { recipientIds: string[]; note: string } | null) => requireSignIn(() => { setShareToast(null); setSharePrefill(prefill); setModals((m) => ({ ...m, share: true })); });
  const handleSaveLists = async (payload: ListMembershipSavePayload) => { await updateSeriesLists(profile.id, payload, locale); setSync((s) => ({ ...s, streaming: s.streaming + 1 })); retry(); };
  return (
    <div className="space-y-8">
      <SeriesProfileBanners partialData={profile.partialData} shareToast={shareToast} />
      <SeriesHeader series={profile} onSelectStatus={(s) => requireSignIn(() => void setWatchStatus(s))} onRemove={() => requireSignIn(() => (profile.lists?.some((l) => !l.isSystem) ? setModals((m) => ({ ...m, untrack: true })) : void remove()))} onManageLists={() => requireSignIn(() => setModals((m) => ({ ...m, manage: true })))} onShare={() => openShare(null)} />
      <SeriesAvailabilitySection seriesId={profile.id} initialEntries={profile.streamingAvailability ?? EMPTY_AVAILABILITY} isAuthenticated={isAuthenticated} />
      <SeriesWatchStreamingsSection seriesId={profile.id} isAuthenticated={isAuthenticated} inWatchlist={profile.tracking.inWatchlist} syncVersion={sync.streaming} />
      <SeriesRecommendationsSection seriesId={profile.id} isAuthenticated={isAuthenticated} syncVersion={sync.recs} onOpenShare={() => openShare(null)} onResendFriend={(item: SentSeriesRecommendationItem) => openShare({ recipientIds: [item.recipient.userId], note: item.note ?? '' })} />
      {isAuthenticated ? <CollaborationSelectionBar selection={selection} onExplore={() => { const target = buildCollaborationsHandoffTarget(selection.selectedPeople); navigate(target.url, { state: target.state }); }} /> : null}
      <CastGrid cast={profile.cast} selection={isAuthenticated ? selection : undefined} />
      <CrewGrid crew={profile.crew} selection={isAuthenticated ? selection : undefined} />
      <SeasonEpisodeList seasons={profile.seasons} onToggleEpisode={(epId, w) => requireSignIn(() => void toggleEpisode(epId, w))} onToggleSeason={(sn, w) => requireSignIn(() => void toggleSeason(sn, w))} />
      <SeriesProfileDialogs profile={profile} lists={lists} manageOpen={modals.manage} untrackOpen={modals.untrack} shareOpen={modals.share} sharePrefill={sharePrefill} onCloseManage={() => setModals((m) => ({ ...m, manage: false }))} onCloseUntrack={() => setModals((m) => ({ ...m, untrack: false }))} onCloseShare={() => setModals((m) => ({ ...m, share: false }))} onShared={(n) => { setShareToast(t('seriesShareSuccess').replace('{count}', String(n))); setSync((s) => ({ ...s, recs: s.recs + 1 })); }} onSaveLists={handleSaveLists} onConfirmRemove={() => { setModals((m) => ({ ...m, untrack: false })); void remove(); }} />
    </div>
  );
}