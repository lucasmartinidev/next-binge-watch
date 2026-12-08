import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as listService from '@/services/listService';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import * as watchlistService from '@/services/watchlistService';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';
import type { WatchlistItem } from '@/types/watchlist';
import { WatchlistView } from './WatchlistView';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
}));

const SVC_NETFLIX = { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };
const SVC_VIKI = { id: 'svc-2', name: 'Viki', websiteUrl: 'https://viki.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };
const SVC_MAX = { id: 'svc-3', name: 'Max', websiteUrl: 'https://max.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };

function makeEntry(id: string, service: typeof SVC_NETFLIX, isSubscribed: boolean): SeriesWatchStreaming {
  return { id, seriesId: 1, streamingServiceId: service.id, service, isSubscribed, watchStatus: 'watching', startedAt: '2026-12-01', finishedAt: null, createdAt: '', updatedAt: '' };
}

function makeSeries(seriesId: number, name: string, entries: SeriesWatchStreaming[]): WatchlistItem {
  return {
    seriesId, name, localizedName: null, imageUrl: null, status: 'watching', genres: ['Drama'], rating: 9,
    watchedEpisodes: 1, totalEpisodes: 10, progressPercent: 10, nextEpisode: null, lists: [], watchStreamings: entries, tvmazeUrl: 'https://tvmaze.com', updatedAt: '',
  };
}

describe('WatchlistView streaming filter & card badges (UT-12)', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('displays card streaming badges, filters across all 4 modes alongside status tabs, and supports pt-BR', async () => {
    const user = userEvent.setup();
    vi.spyOn(listService, 'getLists').mockResolvedValue({ primaryLists: [], customLists: [], availableTags: [] });
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([SVC_NETFLIX, SVC_VIKI, SVC_MAX]);
    vi.spyOn(watchlistService, 'getWatchlist').mockResolvedValue({
      total: 3,
      items: [
        makeSeries(1, 'Show Alpha', [makeEntry('e1', SVC_NETFLIX, true), makeEntry('e2', SVC_VIKI, false), makeEntry('e3', SVC_MAX, false)]),
        makeSeries(2, 'Show Beta', [makeEntry('e4', SVC_VIKI, false)]),
        makeSeries(3, 'Show Gamma', []),
      ],
    });
    render(<I18nProvider><MemoryRouter><WatchlistView /></MemoryRouter></I18nProvider>);
    expect(await screen.findByText('Show Alpha')).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
    const filter = screen.getByLabelText('Streaming');
    await waitFor(() => expect(screen.getByRole('option', { name: 'Netflix' })).toBeInTheDocument());
    await user.selectOptions(filter, 'subscribed');
    expect(screen.getByText('Show Alpha')).toBeInTheDocument();
    expect(screen.queryByText('Show Beta')).not.toBeInTheDocument();
    await user.selectOptions(filter, 'service:svc-2');
    expect(screen.getByText('Show Alpha')).toBeInTheDocument();
    expect(screen.getByText('Show Beta')).toBeInTheDocument();
    expect(screen.queryByText('Show Gamma')).not.toBeInTheDocument();
    await user.selectOptions(filter, 'unlinked');
    expect(screen.getByText('Show Gamma')).toBeInTheDocument();
    expect(screen.queryByText('Show Alpha')).not.toBeInTheDocument();
    await user.selectOptions(filter, 'all');
    await user.click(screen.getByRole('tab', { name: 'Watching' }));
    expect(screen.getByText('Show Alpha')).toBeInTheDocument();
  });

  it('renders localized pt-BR filter options', async () => {
    window.localStorage.setItem('nbw_locale', 'pt-BR');
    vi.spyOn(listService, 'getLists').mockResolvedValue({ primaryLists: [], customLists: [], availableTags: [] });
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([]);
    vi.spyOn(watchlistService, 'getWatchlist').mockResolvedValue({ total: 0, items: [] });
    render(<I18nProvider><MemoryRouter><WatchlistView /></MemoryRouter></I18nProvider>);
    expect(await screen.findByRole('option', { name: 'Todos os serviços' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Minhas Assinaturas Ativas' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Sem Streaming Vinculado' })).toBeInTheDocument();
  });
});
