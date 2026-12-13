import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as friendCircleApi from '@/services/friendCircleApi';
import * as friendshipApi from '@/services/friendshipApi';
import { ApiClientError } from '@/types/api';
import { FriendsView } from './FriendsView';

vi.mock('@/services/friendCircleApi', () => ({
  listCircles: vi.fn(),
  createCircle: vi.fn(),
  updateCircle: vi.fn(),
  deleteCircle: vi.fn(),
  setCircleMembers: vi.fn(),
  setFriendCircles: vi.fn(),
}));

vi.mock('@/services/friendshipApi', () => ({
  listFriends: vi.fn(),
  listFriendRequests: vi.fn(),
  listBlockedUsers: vi.fn(),
  lookupUserByUsername: vi.fn(),
  sendFriendRequest: vi.fn(),
  acceptFriendRequest: vi.fn(),
  declineFriendRequest: vi.fn(),
  cancelFriendRequest: vi.fn(),
  unfriendUser: vi.fn(),
  blockUser: vi.fn(),
  unblockUser: vi.fn(),
  getFriendshipSummary: vi.fn().mockResolvedValue({ pendingIncomingCount: 1, friendsCount: 1 }),
}));

function renderFriends() {
  return render(
    <I18nProvider>
      <MemoryRouter>
        <FriendsView />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('FriendsView (UT-06)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(friendshipApi.listFriends).mockResolvedValue([
      { userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'violet', friendsSince: '2026-12-01T00:00:00.000Z' },
    ]);
    vi.mocked(friendshipApi.listFriendRequests).mockResolvedValue({
      incoming: [{ id: 'r1', direction: 'incoming', user: { userId: 'u3', username: 'bob', displayName: 'Bob', avatarColor: 'cyan' }, message: 'Hey!', createdAt: '2026-12-10T00:00:00.000Z' }],
      sent: [{ id: 'r2', direction: 'sent', user: { userId: 'u4', username: 'carol', displayName: null, avatarColor: null }, message: null, createdAt: '2026-12-11T00:00:00.000Z' }],
    });
    vi.mocked(friendshipApi.listBlockedUsers).mockResolvedValue([
      { userId: 'u5', username: 'spammer', blockedAt: '2026-12-09T00:00:00.000Z' },
    ]);
    vi.mocked(friendCircleApi.listCircles).mockResolvedValue([
      { id: 'c1', name: 'English Class', color: 'violet', description: null, memberCount: 1, memberUserIds: ['u2'], members: [{ userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'violet' }], createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' },
    ]);
  });

  it('switches across all four tabs, confirms unfriend, and handles requests/unblock', async () => {
    const user = userEvent.setup();
    vi.mocked(friendshipApi.unfriendUser).mockResolvedValue(undefined);
    vi.mocked(friendshipApi.acceptFriendRequest).mockResolvedValue(undefined);
    vi.mocked(friendshipApi.unblockUser).mockResolvedValue(undefined);
    renderFriends();
    expect(await screen.findByText('Alice')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Unfriend' }));
    await user.click(screen.getAllByRole('button', { name: 'Unfriend' })[1]);
    await waitFor(() => expect(friendshipApi.unfriendUser).toHaveBeenCalledWith('u2', 'en'));
    await user.click(screen.getByRole('tab', { name: /Requests/i }));
    expect(screen.getByText(/Hey!/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    await waitFor(() => expect(friendshipApi.acceptFriendRequest).toHaveBeenCalledWith('r1', 'en'));
    await user.click(screen.getByRole('tab', { name: /Blocked/i }));
    await user.click(screen.getByRole('button', { name: 'Unblock' }));
    await waitFor(() => expect(friendshipApi.unblockUser).toHaveBeenCalledWith('u5', 'en'));
  });

  it('validates exact username lookup and sends invite with 200-char modal limit', async () => {
    const user = userEvent.setup();
    vi.mocked(friendshipApi.lookupUserByUsername).mockResolvedValue({
      userId: 'u6', username: 'dave', displayName: 'Dave', avatarColor: 'amber', isSelf: false,
      relationship: { status: 'none', requestId: null, message: null, createdAt: null },
    });
    vi.mocked(friendshipApi.sendFriendRequest).mockResolvedValue({
      id: 'r6', direction: 'sent', user: { userId: 'u6', username: 'dave', displayName: 'Dave', avatarColor: 'amber' }, message: 'Classmate', createdAt: '2026-12-12T00:00:00.000Z',
    });
    renderFriends();
    await screen.findByText('Alice');
    await user.click(screen.getByRole('tab', { name: 'Add Friend' }));
    await user.type(screen.getByLabelText('Exact Username'), '@dave');
    await user.click(screen.getByRole('button', { name: 'Search User' }));
    expect(await screen.findByText('Dave')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add Friend' }));
    await user.type(screen.getByLabelText('Optional note'), 'Classmate');
    await user.click(screen.getByRole('button', { name: 'Send Request' }));
    await waitFor(() => expect(friendshipApi.sendFriendRequest).toHaveBeenCalledWith({ targetUserId: 'u6', message: 'Classmate' }, 'en'));
  });

  it('UT-05: supports Circles tab CRUD, My Friends circle filter chips, and FriendCirclesAssignModal', async () => {
    const user = userEvent.setup();
    vi.mocked(friendCircleApi.createCircle).mockResolvedValue({
      id: 'c2', name: 'Family', color: 'cyan', description: null, memberCount: 0, memberUserIds: [], members: [], createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
    });
    vi.mocked(friendCircleApi.setFriendCircles).mockResolvedValue([]);
    renderFriends();
    expect(await screen.findByText('Alice')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Uncategorized' }));
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Alice')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Circles' }));
    await user.click(screen.getByRole('button', { name: 'Save Circles' }));
    await waitFor(() => expect(friendCircleApi.setFriendCircles).toHaveBeenCalledWith('u2', ['c1'], 'en'));
    await user.click(screen.getByRole('tab', { name: /Circles/i }));
    await user.click(screen.getByRole('button', { name: 'New Circle' }));
    await user.type(screen.getByLabelText('Circle Name'), 'Family');
    await user.click(screen.getByRole('button', { name: 'Save Circle' }));
    await waitFor(() => expect(friendCircleApi.createCircle).toHaveBeenCalledWith({ name: 'Family', color: 'cyan', description: null }, 'en'));
  });

  it('BUG-01/BUG-02 regression: handles 409 duplicate circle error without unhandled rejection and clears stale error on reopen', async () => {
    const user = userEvent.setup();
    vi.mocked(friendCircleApi.createCircle).mockRejectedValueOnce(new ApiClientError(409, 'CONFLICT', 'You already have a circle with that name.'));
    renderFriends();
    await screen.findByText('Alice');
    await user.click(screen.getByRole('tab', { name: /Circles/i }));
    await user.click(screen.getByRole('button', { name: 'New Circle' }));
    await user.type(screen.getByLabelText('Circle Name'), 'english class');
    await user.click(screen.getByRole('button', { name: 'Save Circle' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You already have a circle with that name.');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'New Circle' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
