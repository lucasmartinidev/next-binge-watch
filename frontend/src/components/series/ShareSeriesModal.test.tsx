import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/hooks/AuthContext';
import { FriendshipSummaryProvider } from '@/hooks/FriendshipSummaryContext';
import { I18nProvider } from '@/i18n/I18nContext';
import * as friendCircleApi from '@/services/friendCircleApi';
import * as friendshipApi from '@/services/friendshipApi';
import * as seriesShareApi from '@/services/seriesShareApi';
import * as seriesShareContextApi from '@/services/seriesShareContextApi';
import { ShareSeriesModal } from './ShareSeriesModal';

const ALICE = { userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const, friendsSince: '2026-12-01T00:00:00Z', circles: [] };

function renderModal(onShared = vi.fn(), onClose = vi.fn(), initialRecipientIds?: string[], initialNote?: string) {
  return render(
    <AuthProvider>
      <I18nProvider>
        <MemoryRouter>
          <FriendshipSummaryProvider>
            <ShareSeriesModal isOpen series={{ id: 169, name: 'Breaking Bad' }} initialRecipientIds={initialRecipientIds} initialNote={initialNote} onClose={onClose} onShared={onShared} />
          </FriendshipSummaryProvider>
        </MemoryRouter>
      </I18nProvider>
    </AuthProvider>,
  );
}

describe('ShareSeriesModal (UT-05, UT-06)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('shows zero-friends guidance when user has no friends', async () => {
    vi.spyOn(friendshipApi, 'listFriends').mockResolvedValue([]);
    vi.spyOn(friendshipApi, 'listFriendRequests').mockResolvedValue({ incoming: [], sent: [] });
    vi.spyOn(friendshipApi, 'listBlockedUsers').mockResolvedValue([]);
    vi.spyOn(friendCircleApi, 'listCircles').mockResolvedValue([]);
    vi.spyOn(seriesShareContextApi, 'getSeriesRecommendationCandidates').mockResolvedValue({ seriesId: 169, candidates: [] });
    renderModal();
    expect(await screen.findByText('You do not have any accepted friends yet.')).toBeInTheDocument();
    expect(screen.getByRole('dialog').parentElement?.parentElement).toBe(document.body);
    expect(screen.getByRole('link', { name: 'Go to Friends' })).toHaveAttribute('href', '/friends');
  });

  it('validates recipient selection, counts note chars, and sends recommendation', async () => {
    vi.spyOn(friendshipApi, 'listFriends').mockResolvedValue([ALICE]);
    vi.spyOn(friendshipApi, 'listFriendRequests').mockResolvedValue({ incoming: [], sent: [] });
    vi.spyOn(friendshipApi, 'listBlockedUsers').mockResolvedValue([]);
    vi.spyOn(friendCircleApi, 'listCircles').mockResolvedValue([]);
    vi.spyOn(seriesShareContextApi, 'getSeriesRecommendationCandidates').mockResolvedValue({ seriesId: 169, candidates: [] });
    const shareSpy = vi.spyOn(seriesShareApi, 'createSeriesShares').mockResolvedValue({ deliveredCount: 1 });
    const onShared = vi.fn();
    const onClose = vi.fn();
    renderModal(onShared, onClose);
    fireEvent.click(await screen.findByRole('button', { name: 'Send Recommendation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Select at least one friend');
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.change(screen.getByLabelText('Optional note'), { target: { value: 'Watch this!' } });
    expect(screen.getByText('11/280')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Send Recommendation' }));
    await waitFor(() => expect(shareSpy).toHaveBeenCalledWith({ seriesId: 169, recipientUserIds: ['u2'], note: 'Watch this!' }, 'en'));
    expect(onShared).toHaveBeenCalledWith(1);
    expect(onClose).toHaveBeenCalled();
  });

  it('renders smart candidate badges, Rakuten Viki warning, quick filters, and keeps checkbox enabled', async () => {
    vi.spyOn(friendshipApi, 'listFriends').mockResolvedValue([ALICE]);
    vi.spyOn(friendshipApi, 'listFriendRequests').mockResolvedValue({ incoming: [], sent: [] });
    vi.spyOn(friendshipApi, 'listBlockedUsers').mockResolvedValue([]);
    vi.spyOn(friendCircleApi, 'listCircles').mockResolvedValue([]);
    vi.spyOn(seriesShareContextApi, 'getSeriesRecommendationCandidates').mockResolvedValue({
      seriesId: 169,
      candidates: [{
        userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'cyan',
        alreadyRecommendedByMe: true, lastRecommendedAt: '2026-12-10T00:00:00Z',
        progressHidden: false, watchStatus: 'watched', watchedEpisodes: 10, totalEpisodes: 10, progressPercent: 100,
        visibleCustomListNames: ['Sci-Fi Classics'], subscriptionsHidden: false,
        activeSubscriptions: [{ streamingServiceId: 'viki', name: 'Rakuten Viki', logoUrl: null }],
        matchingStreamings: [{ streamingServiceId: 'viki', name: 'Rakuten Viki', logoUrl: null }],
        audioPreferenceHidden: false, audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR',
        audioCompatibility: { status: 'incompatible', severity: 'warning', reason: 'subtitled_only_platform', matchingPlatformNames: [], conflictingPlatformNames: ['Rakuten Viki'] },
      }],
    });
    renderModal(vi.fn(), vi.fn(), ['u2'], 'Check S2');
    expect(await screen.findByText('Already recommended')).toBeInTheDocument();
    expect(screen.getByText('Sci-Fi Classics')).toBeInTheDocument();
    expect(screen.getByText('Subscribes to Rakuten Viki')).toBeInTheDocument();
    expect(screen.getByText('Subtitled only on Rakuten Viki')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeEnabled();
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByLabelText('Optional note')).toHaveValue('Check S2');
    fireEvent.click(screen.getByRole('button', { name: 'Hide already watched/saved' }));
    expect(screen.getByText('No friends match the selected filters.')).toBeInTheDocument();
  });
});
