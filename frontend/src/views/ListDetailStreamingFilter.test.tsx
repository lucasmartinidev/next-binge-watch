import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as listService from '@/services/listService';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';
import type { WatchlistItem } from '@/types/watchlist';
import { ListDetailView } from './ListDetailView';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
}));

const SVC_NETFLIX = { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };
const SVC_OLD = { id: 'svc-old', name: 'OldTV', websiteUrl: 'https://old.example', logoUrl: null, countries: [], isActive: false, createdAt: '', updatedAt: '' };

function makeEntry(id: string, service: typeof SVC_NETFLIX, isSubscribed: boolean): SeriesWatchStreaming {
  return { id, seriesId: 1, streamingServiceId: service.id, service, isSubscribed, watchStatus: 'watching', startedAt: '2026-12-01', finishedAt: null, createdAt: '', updatedAt: '' };
}

function makeSeries(seriesId: number, name: string, entries: SeriesWatchStreaming[]): WatchlistItem {
  return {
    seriesId, name, localizedName: null, imageUrl: null, status: 'watching', genres: ['Drama'], rating: 9,
    watchedEpisodes: 1, totalEpisodes: 10, progressPercent: 10, nextEpisode: null, lists: [], watchStreamings: entries, tvmazeUrl: 'https://tvmaze.com', updatedAt: '',
  };
}

describe('ListDetailView streaming filter & card badges (UT-12)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('filters series lists by streaming mode including historical inactive service and hides filter on person lists', async () => {
    const user = userEvent.setup();
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([SVC_NETFLIX]);
    vi.spyOn(listService, 'getListDetail')
      .mockResolvedValueOnce({
        list: { id: 'c-series', isSystem: false, systemKey: null, entityType: 'series', name: 'Favorites', description: null, icon: 'star', color: 'amber', tags: [], itemCount: 3, updatedAt: '' },
        items: [
          makeSeries(1, 'Subscribed Show', [makeEntry('e1', SVC_NETFLIX, true)]),
          makeSeries(2, 'Archived Show', [makeEntry('e2', SVC_OLD, false)]),
          makeSeries(3, 'Plain Show', []),
        ],
      })
      .mockResolvedValueOnce({
        list: { id: 'c-person', isSystem: false, systemKey: null, entityType: 'person', name: 'Actors', description: null, icon: 'users', color: 'pink', tags: [], itemCount: 0, updatedAt: '' },
        items: [],
      });
    const seriesRender = render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/watchlist/c-series']}>
          <Routes><Route path="/watchlist/:listId" element={<ListDetailView />} /></Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(await screen.findByText('Subscribed Show')).toBeInTheDocument();
    const filter = screen.getByLabelText('Streaming');
    await waitFor(() => expect(screen.getByRole('option', { name: 'OldTV (Catalog inactive)' })).toBeInTheDocument());
    await user.selectOptions(filter, 'subscribed');
    expect(screen.getByText('Subscribed Show')).toBeInTheDocument();
    expect(screen.queryByText('Archived Show')).not.toBeInTheDocument();
    await user.selectOptions(filter, 'service:svc-old');
    expect(screen.getByText('Archived Show')).toBeInTheDocument();
    expect(screen.queryByText('Plain Show')).not.toBeInTheDocument();
    await user.selectOptions(filter, 'unlinked');
    expect(screen.getByText('Plain Show')).toBeInTheDocument();
    seriesRender.unmount();

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/watchlist/c-person']}>
          <Routes><Route path="/watchlist/:listId" element={<ListDetailView />} /></Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(await screen.findByRole('heading', { name: 'Actors' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Streaming')).not.toBeInTheDocument();
  });
});
