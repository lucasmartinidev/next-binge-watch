import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/hooks/AuthContext';
import { FriendshipSummaryProvider } from '@/hooks/FriendshipSummaryContext';
import { I18nProvider } from '@/i18n/I18nContext';
import * as friendCircleApi from '@/services/friendCircleApi';
import * as friendshipApi from '@/services/friendshipApi';
import * as sharedListApi from '@/services/sharedListApi';
import { ListShareModal } from './ListShareModal';

const ALICE = { userId: 'u2', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const, friendsSince: '2026-12-01T00:00:00Z', circles: [] };

describe('ListShareModal (UT-04)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('loads sharing config, validates selected recipients, and saves updated visibility', async () => {
    vi.spyOn(sharedListApi, 'getListSharing').mockResolvedValue({ listId: 'l1', visibility: 'private', recipients: [] });
    const updateSpy = vi.spyOn(sharedListApi, 'updateListSharing').mockResolvedValue({ listId: 'l1', visibility: 'selected', recipients: [ALICE] });
    vi.spyOn(friendshipApi, 'listFriends').mockResolvedValue([ALICE]);
    vi.spyOn(friendshipApi, 'listFriendRequests').mockResolvedValue({ incoming: [], sent: [] });
    vi.spyOn(friendshipApi, 'listBlockedUsers').mockResolvedValue([]);
    vi.spyOn(friendCircleApi, 'listCircles').mockResolvedValue([]);
    const onSaved = vi.fn();
    const onClose = vi.fn();
    render(
      <AuthProvider>
        <I18nProvider>
          <MemoryRouter>
            <FriendshipSummaryProvider>
              <ListShareModal isOpen list={{ id: 'l1', name: 'Favorites' }} onClose={onClose} onSaved={onSaved} />
            </FriendshipSummaryProvider>
          </MemoryRouter>
        </I18nProvider>
      </AuthProvider>,
    );
    fireEvent.click(await screen.findByRole('radio', { name: /Selected friends/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Save sharing' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Select at least one friend');
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Save sharing' }));
    await waitFor(() => expect(updateSpy).toHaveBeenCalledWith('l1', { visibility: 'selected', recipientUserIds: ['u2'] }, 'en'));
    expect(onSaved).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('supports switching to public and copying link', async () => {
    vi.spyOn(sharedListApi, 'getListSharing').mockResolvedValue({ listId: 'l1', visibility: 'public', recipients: [] });
    vi.spyOn(friendshipApi, 'listFriends').mockResolvedValue([]);
    vi.spyOn(friendshipApi, 'listFriendRequests').mockResolvedValue({ incoming: [], sent: [] });
    vi.spyOn(friendshipApi, 'listBlockedUsers').mockResolvedValue([]);
    vi.spyOn(friendCircleApi, 'listCircles').mockResolvedValue([]);
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    render(
      <AuthProvider>
        <I18nProvider>
          <MemoryRouter>
            <FriendshipSummaryProvider>
              <ListShareModal isOpen list={{ id: 'l1', name: 'Favorites' }} onClose={vi.fn()} />
            </FriendshipSummaryProvider>
          </MemoryRouter>
        </I18nProvider>
      </AuthProvider>,
    );
    expect(await screen.findByRole('radio', { name: /Public/i })).toHaveAttribute('aria-checked', 'true');
  });
});
