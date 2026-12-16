import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/hooks/AuthContext';
import { FriendshipSummaryProvider } from '@/hooks/FriendshipSummaryContext';
import { I18nProvider } from '@/i18n/I18nContext';
import * as friendCircleApi from '@/services/friendCircleApi';
import * as friendshipApi from '@/services/friendshipApi';
import * as seriesShareApi from '@/services/seriesShareApi';
import { ShareSeriesModal } from './ShareSeriesModal';

const ALICE = { userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const, friendsSince: '2026-12-01T00:00:00Z', circles: [] };

function renderModal(onShared = vi.fn(), onClose = vi.fn()) {
  return render(
    <AuthProvider>
      <I18nProvider>
        <MemoryRouter>
          <FriendshipSummaryProvider>
            <ShareSeriesModal isOpen series={{ id: 169, name: 'Breaking Bad' }} onClose={onClose} onShared={onShared} />
          </FriendshipSummaryProvider>
        </MemoryRouter>
      </I18nProvider>
    </AuthProvider>,
  );
}

describe('ShareSeriesModal (UT-05)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('shows zero-friends guidance when user has no friends', async () => {
    vi.spyOn(friendshipApi, 'listFriends').mockResolvedValue([]);
    vi.spyOn(friendshipApi, 'listFriendRequests').mockResolvedValue({ incoming: [], sent: [] });
    vi.spyOn(friendshipApi, 'listBlockedUsers').mockResolvedValue([]);
    vi.spyOn(friendCircleApi, 'listCircles').mockResolvedValue([]);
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
});
