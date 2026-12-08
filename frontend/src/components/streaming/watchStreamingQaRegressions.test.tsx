import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListMembershipModal } from '@/components/lists/ListMembershipModal';
import { SeriesWatchStreamingsSection } from '@/components/series/SeriesWatchStreamingsSection';
import { EN_DICTIONARY } from '@/i18n/en';
import { I18nProvider } from '@/i18n/I18nContext';
import { I18nContext } from '@/i18n/i18nContextValue';
import * as listService from '@/services/listService';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import * as subscriptionApi from '@/services/subscriptionApi';
import * as watchStreamingApi from '@/services/watchStreamingApi';
import * as watchlistService from '@/services/watchlistService';
import { WatchlistView } from '@/views/WatchlistView';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
}));

const SVC = { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };
const ENTRY = {
  id: 'e-1', seriesId: 10, streamingServiceId: 'svc-1', service: SVC, isSubscribed: true,
  watchStatus: 'watching' as const, startedAt: '2026-12-01', finishedAt: null, createdAt: '', updatedAt: '',
};

describe('Watch Streamings QA Regressions (BUG-01..BUG-04)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('BUG-01 & BUG-03: portals SeriesWatchStreamingModal and ConfirmDialog to document.body and manages focus', async () => {
    const user = userEvent.setup();
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([SVC]);
    vi.spyOn(subscriptionApi, 'listSubscriptions').mockResolvedValue({
      subscriptions: [],
      summary: { activeCount: 1, inactiveCount: 0, pricedActiveCount: 0, unpricedActiveCount: 1, estimatedMonthlySpend: 0, currency: 'BRL', activeServiceIds: ['svc-1'] },
    });
    vi.spyOn(watchStreamingApi, 'listSeriesWatchStreamings').mockResolvedValue([ENTRY]);
    const { container } = render(
      <I18nContext.Provider value={{ locale: 'en', t: (k) => EN_DICTIONARY[k], dictionary: EN_DICTIONARY, setLocale: async () => {} }}>
        <SeriesWatchStreamingsSection seriesId={10} isAuthenticated inWatchlist />
      </I18nContext.Provider>,
    );
    const addBtn = await screen.findByRole('button', { name: 'Add Streaming' });
    await user.click(addBtn);
    const dialog = screen.getByRole('dialog');
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);
    expect(document.activeElement).toBe(dialog);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.activeElement).toBe(addBtn);
    const deleteBtn = await screen.findByRole('button', { name: 'Delete Netflix' });
    await user.click(deleteBtn);
    const alertDialog = screen.getByRole('alertdialog');
    expect(container.contains(alertDialog)).toBe(false);
    expect(document.activeElement).toBe(alertDialog);
  });

  it('BUG-02 & BUG-03: portals ListMembershipModal outside space-y wrapper with pinned footer and focuses dialog', () => {
    const { container } = render(
      <div className="space-y-8">
        <I18nContext.Provider value={{ locale: 'en', t: (k) => EN_DICTIONARY[k], dictionary: EN_DICTIONARY, setLocale: async () => {} }}>
          <ListMembershipModal isOpen entityType="series" entityTitle="Dark" allLists={[]} currentListIds={[]} onClose={vi.fn()} onSave={vi.fn().mockResolvedValue(undefined)} />
        </I18nContext.Provider>
      </div>,
    );
    const dialog = screen.getByRole('dialog');
    expect(container.contains(dialog)).toBe(false);
    expect(document.activeElement).toBe(dialog);
    expect(dialog.className).toContain('flex-col');
  });

  it('BUG-04: shows streaming-filter-specific empty state on WatchlistView when filter excludes tracked shows', async () => {
    const user = userEvent.setup();
    vi.spyOn(listService, 'getLists').mockResolvedValue({ primaryLists: [], customLists: [], availableTags: [] });
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([SVC]);
    vi.spyOn(watchlistService, 'getWatchlist').mockResolvedValue({
      total: 1,
      items: [{
        seriesId: 10, name: 'Breaking Bad', localizedName: null, imageUrl: null, status: 'watching',
        genres: ['Drama'], rating: 9.2, watchedEpisodes: 0, totalEpisodes: 10, progressPercent: 0,
        nextEpisode: null, lists: [], watchStreamings: [ENTRY], tvmazeUrl: 'https://tvmaze.com', updatedAt: '',
      }],
    });
    render(<I18nProvider><MemoryRouter><WatchlistView /></MemoryRouter></I18nProvider>);
    expect(await screen.findByText('Breaking Bad')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Streaming'), 'unlinked');
    expect(screen.getByText('No series match this streaming filter')).toBeInTheDocument();
    expect(screen.queryByText('Your watchlist is empty')).not.toBeInTheDocument();
  });
});
