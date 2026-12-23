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
  profile: SeriesProfile;
  lists: UserListSummary[];
  manageOpen: boolean;
  untrackOpen: boolean;
  shareOpen: boolean;
  sharePrefill: { recipientIds: string[]; note: string } | null;
  onCloseManage: () => void;
  onCloseUntrack: () => void;
  onCloseShare: () => void;
  onShared: (count: number) => void;
  onSaveLists: (payload: ListMembershipSavePayload) => Promise<void>;
  onConfirmRemove: () => void;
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

export function SeriesProfileView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const { isAuthenticated, requireSignIn } = useRequireAuthAction();
  const { profile, loading, error, retry, setWatchStatus, remove, toggleEpisode, toggleSeason } = useSeriesProfile(Number(id));
  const [manageOpen, setManageOpen] = useState(false);
  const [untrackOpen, setUntrackOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharePrefill, setSharePrefill] = useState<{ recipientIds: string[]; note: string } | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [streamingSyncVersion, setStreamingSyncVersion] = useState(0);
  const [recsSyncVersion, setRecsSyncVersion] = useState(0);
  const { lists } = useLists({ enabled: Boolean(profile) && isAuthenticated });
  const selection = useCollaborationSelection(profile ? countDistinctSeriesPeople(profile.cast, profile.crew) : 0, id ?? '');
  usePageGenreTheme(resolveGenreTheme(profile?.genres ?? []));
  if (loading) return <LoadingState />;
  if (error || !profile) return <ErrorState message={error ?? t('genericError')} onRetry={retry} />;
  const handleSaveLists = async (payload: ListMembershipSavePayload) => { await updateSeriesLists(profile.id, payload, locale); setStreamingSyncVersion((v) => v + 1); retry(); };
  const handleExplore = () => { const target = buildCollaborationsHandoffTarget(selection.selectedPeople); navigate(target.url, { state: target.state }); };
  const openShareModal = () => requireSignIn(() => { setShareToast(null); setSharePrefill(null); setShareOpen(true); });
  const handleResend = (item: SentSeriesRecommendationItem) => requireSignIn(() => { setShareToast(null); setSharePrefill({ recipientIds: [item.recipient.userId], note: item.note ?? '' }); setShareOpen(true); });
  return (
    <div className="space-y-8">
      {profile.partialData ? <p role="status" className="rounded-control border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-200 backdrop-blur-md">{t('seriesPartialWarning')}</p> : null}
      {shareToast ? <p role="status" className="rounded-control border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-200">{shareToast}</p> : null}
      <SeriesHeader series={profile} onSelectStatus={(s) => requireSignIn(() => void setWatchStatus(s))} onRemove={() => requireSignIn(() => (profile.lists?.some((l) => !l.isSystem) ? setUntrackOpen(true) : void remove()))} onManageLists={() => requireSignIn(() => setManageOpen(true))} onShare={openShareModal} />
      <SeriesAvailabilitySection seriesId={profile.id} initialEntries={profile.streamingAvailability ?? EMPTY_AVAILABILITY} isAuthenticated={isAuthenticated} />
      <SeriesWatchStreamingsSection seriesId={profile.id} isAuthenticated={isAuthenticated} inWatchlist={profile.tracking.inWatchlist} syncVersion={streamingSyncVersion} />
      <SeriesRecommendationsSection seriesId={profile.id} isAuthenticated={isAuthenticated} syncVersion={recsSyncVersion} onOpenShare={openShareModal} onResendFriend={handleResend} />
      {isAuthenticated ? <CollaborationSelectionBar selection={selection} onExplore={handleExplore} /> : null}
      <CastGrid cast={profile.cast} selection={isAuthenticated ? selection : undefined} />
      <CrewGrid crew={profile.crew} selection={isAuthenticated ? selection : undefined} />
      <SeasonEpisodeList seasons={profile.seasons} onToggleEpisode={(epId, w) => requireSignIn(() => void toggleEpisode(epId, w))} onToggleSeason={(sn, w) => requireSignIn(() => void toggleSeason(sn, w))} />
      <SeriesProfileDialogs profile={profile} lists={lists} manageOpen={manageOpen} untrackOpen={untrackOpen} shareOpen={shareOpen} sharePrefill={sharePrefill} onCloseManage={() => setManageOpen(false)} onCloseUntrack={() => setUntrackOpen(false)} onCloseShare={() => setShareOpen(false)} onShared={(n) => { setShareToast(t('seriesShareSuccess').replace('{count}', String(n))); setRecsSyncVersion((v) => v + 1); }} onSaveLists={handleSaveLists} onConfirmRemove={() => { setUntrackOpen(false); void remove(); }} />
    </div>
  );
}
