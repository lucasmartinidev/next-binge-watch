import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as sharedListApi from '@/services/sharedListApi';
import * as watchlistService from '@/services/watchlistService';
import { ApiClientError } from '@/types/api';
import { SharedListDetailView } from './SharedListDetailView';

const OWNER = { userId: 'u1', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const };

function renderView(path = '/u/alice/lists/l1') {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/u/:username/lists/:listId" element={<SharedListDetailView />} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('SharedListDetailView (UT-04)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('renders series list with owner progress, read-only badge, and quick-add', async () => {
    vi.spyOn(sharedListApi, 'getSharedListDetail').mockResolvedValue({
      list: { id: 'l1', isSystem: false, systemKey: null, entityType: 'series', name: 'Top Sci-Fi', description: 'Best shows', icon: 'star', color: 'cyan', tags: [], itemCount: 1, updatedAt: '2026-12-12T00:00:00Z' },
      owner: OWNER, isOwner: false,
      items: [{
        seriesId: 10, name: 'Severance', localizedName: null, imageUrl: null, genres: ['Sci-Fi'], rating: 9.1,
        tvmazeUrl: 'https://tvmaze.com/shows/10', ownerStatus: 'watching', ownerWatchedEpisodes: 5,
        ownerTotalEpisodes: 9, ownerProgressPercent: 56, viewerInWatchlist: false, viewerStatus: null,
      }],
    });
    const addSpy = vi.spyOn(watchlistService, 'addToWatchlist').mockResolvedValue({} as never);
    renderView();
    expect(await screen.findByText('Top Sci-Fi')).toBeInTheDocument();
    expect(screen.getByText('Read-only')).toBeInTheDocument();
    expect(screen.getByText(/5\/9 ep\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add to my watchlist' }));
    await waitFor(() => expect(addSpy).toHaveBeenCalledWith({ seriesId: 10, status: 'want_to_watch', locale: 'en' }));
    expect(await screen.findByText('In your watchlist')).toBeInTheDocument();
  });

  it('renders not-found state on 404 and person list items', async () => {
    vi.spyOn(sharedListApi, 'getSharedListDetail').mockRejectedValueOnce(new ApiClientError(404, 'NOT_FOUND', 'Missing'));
    renderView('/u/alice/lists/missing');
    expect(await screen.findByText('List unavailable')).toBeInTheDocument();

    vi.spyOn(sharedListApi, 'getSharedListDetail').mockResolvedValueOnce({
      list: { id: 'l2', isSystem: false, systemKey: null, entityType: 'person', name: 'Directors', description: null, icon: 'users', color: 'pink', tags: [], itemCount: 1, updatedAt: '2026-12-12T00:00:00Z' },
      owner: OWNER, isOwner: false,
      items: [{ personId: 55, name: 'Vince Gilligan', imageUrl: null, country: 'US', tvmazeUrl: 'https://tvmaze.com/people/55', viewerInCustomLists: false }],
    });
    renderView('/u/alice/lists/l2');
    expect(await screen.findByText('Vince Gilligan')).toBeInTheDocument();
    expect(screen.getByText('View person')).toBeInTheDocument();
  });
});
