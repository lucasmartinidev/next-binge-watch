import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as seriesShareApi from '@/services/seriesShareApi';
import * as sharedListApi from '@/services/sharedListApi';
import * as watchlistService from '@/services/watchlistService';
import { SharedWithMeView } from './SharedWithMeView';

const ALICE = { userId: 'u1', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const };
const BOB = { userId: 'u2', username: 'bob', displayName: 'Bob', avatarColor: 'violet' as const };

function renderHub() {
  return render(
    <I18nProvider>
      <MemoryRouter>
        <SharedWithMeView />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('SharedWithMeView (UT-04)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('filters shared lists by search and owner, and confirms leaving share', async () => {
    vi.spyOn(seriesShareApi, 'listSeriesShareInbox').mockResolvedValue({ items: [], unreadCount: 0 });
    vi.spyOn(sharedListApi, 'getSharedWithMeLists').mockResolvedValue([
      { listId: 'l1', isSystem: false, systemKey: null, entityType: 'series', name: 'Sci-Fi Picks', description: null, icon: 'star', color: 'cyan', itemCount: 3, sharedAt: '2026-12-12T00:00:00Z', owner: ALICE },
      { listId: 'l2', isSystem: false, systemKey: null, entityType: 'person', name: 'Directors', description: null, icon: 'users', color: 'pink', itemCount: 2, sharedAt: '2026-12-12T00:00:00Z', owner: BOB },
    ]);
    const leaveSpy = vi.spyOn(sharedListApi, 'leaveSharedList').mockResolvedValue();
    renderHub();
    expect(await screen.findByText('Sci-Fi Picks')).toBeInTheDocument();
    expect(screen.getByText('Directors')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Filter shared lists by name or friend...')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nomatch-xyz' } });
    expect(screen.getByRole('status')).toHaveTextContent('No shared lists match your filter.');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Sci-Fi' } });
    expect(screen.queryByText('Directors')).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Leave share' })[0]);
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(leaveSpy).toHaveBeenCalledWith('l1', 'en'));
    await waitFor(() => expect(screen.queryByText('Sci-Fi Picks')).not.toBeInTheDocument());
  });

  it('switches to Recommended Series tab, adds to watchlist, marks read, and dismisses', async () => {
    vi.spyOn(sharedListApi, 'getSharedWithMeLists').mockResolvedValue([]);
    vi.spyOn(seriesShareApi, 'listSeriesShareInbox').mockResolvedValue({
      unreadCount: 1,
      items: [{
        id: 's1',
        series: { id: 169, name: 'Breaking Bad', localizedName: null, imageUrl: null, genres: ['Drama'], rating: 9.2, tvmazeUrl: 'https://tvmaze.com/shows/169' },
        sender: ALICE, note: 'Watch ASAP', isRead: false, sharedAt: '2026-12-12T00:00:00Z', viewerInWatchlist: false, viewerStatus: null,
      }],
    });
    const addSpy = vi.spyOn(watchlistService, 'addToWatchlist').mockResolvedValue({} as never);
    const readSpy = vi.spyOn(seriesShareApi, 'markSeriesShareRead').mockResolvedValue();
    const dismissSpy = vi.spyOn(seriesShareApi, 'dismissSeriesShare').mockResolvedValue();
    renderHub();
    fireEvent.click(await screen.findByRole('tab', { name: /Recommended Series/i }));
    expect(await screen.findByText('Breaking Bad')).toBeInTheDocument();
    expect(screen.getByText('Watch ASAP')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add to Watchlist' }));
    await waitFor(() => expect(addSpy).toHaveBeenCalledWith({ seriesId: 169, status: 'want_to_watch', locale: 'en' }));
    await waitFor(() => expect(readSpy).toHaveBeenCalledWith('s1', 'en'));
    expect(await screen.findByText('In your Watchlist')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(dismissSpy).toHaveBeenCalledWith('s1', 'en'));
    await waitFor(() => expect(screen.queryByText('Breaking Bad')).not.toBeInTheDocument());
  });
});
