import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EN_DICTIONARY } from '@/i18n/en';
import { I18nContext } from '@/i18n/i18nContextValue';
import { PT_BR_DICTIONARY } from '@/i18n/ptBR';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import * as subscriptionApi from '@/services/subscriptionApi';
import * as watchStreamingApi from '@/services/watchStreamingApi';
import type { SeriesWatchStreaming } from '@/types/watchStreaming';
import { SeriesWatchStreamingsSection } from './SeriesWatchStreamingsSection';

const SVC_NETFLIX = { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };
const SVC_VIKI = { id: 'svc-2', name: 'Viki Rakuten', websiteUrl: 'https://viki.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };
const SVC_OLD = { id: 'svc-3', name: 'OldStream', websiteUrl: 'https://old.example', logoUrl: null, countries: [], isActive: false, createdAt: '', updatedAt: '' };

const ENTRIES: SeriesWatchStreaming[] = [
  { id: 'e-1', seriesId: 50, streamingServiceId: 'svc-1', service: SVC_NETFLIX, isSubscribed: true, watchStatus: 'watching', startedAt: '2026-12-01', finishedAt: null, createdAt: '', updatedAt: '' },
  { id: 'e-2', seriesId: 50, streamingServiceId: 'svc-3', service: SVC_OLD, isSubscribed: false, watchStatus: 'watched', startedAt: '2023-01-10', finishedAt: '2023-02-05', createdAt: '', updatedAt: '' },
];

function renderSection(props: { isAuthenticated: boolean; inWatchlist: boolean; locale?: 'en' | 'pt-BR' }) {
  const locale = props.locale ?? 'en';
  const dictionary = locale === 'pt-BR' ? PT_BR_DICTIONARY : EN_DICTIONARY;
  return render(
    <I18nContext.Provider value={{ locale, t: (key) => dictionary[key], dictionary, setLocale: async () => {} }}>
      <SeriesWatchStreamingsSection seriesId={50} isAuthenticated={props.isAuthenticated} inWatchlist={props.inWatchlist} />
    </I18nContext.Provider>,
  );
}

describe('SeriesWatchStreamingsSection (UT-11)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue([SVC_NETFLIX, SVC_VIKI]);
    vi.spyOn(subscriptionApi, 'listSubscriptions').mockResolvedValue({
      subscriptions: [],
      summary: { activeCount: 1, inactiveCount: 0, pricedActiveCount: 0, unpricedActiveCount: 1, estimatedMonthlySpend: 0, currency: 'BRL', activeServiceIds: ['svc-1'] },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows prompts when visitor or untracked and localized pt-BR labels', () => {
    const first = renderSection({ isAuthenticated: false, inWatchlist: false, locale: 'pt-BR' });
    expect(screen.getByText('Onde Assisto / Assisti')).toBeInTheDocument();
    expect(screen.getByText(PT_BR_DICTIONARY.watchStreamingsSignInPrompt)).toBeInTheDocument();
    first.unmount();
    renderSection({ isAuthenticated: true, inWatchlist: false, locale: 'pt-BR' });
    expect(screen.getByText(PT_BR_DICTIONARY.watchStreamingsTrackToManage)).toBeInTheDocument();
  });

  it('adds, edits with dynamic status dates, preserves deactivated services, and deletes with confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(watchStreamingApi, 'listSeriesWatchStreamings').mockResolvedValue(ENTRIES);
    const createSpy = vi.spyOn(watchStreamingApi, 'createSeriesWatchStreaming').mockResolvedValue(ENTRIES[0]);
    const updateSpy = vi.spyOn(watchStreamingApi, 'updateSeriesWatchStreaming').mockResolvedValue(ENTRIES[1]);
    const deleteSpy = vi.spyOn(watchStreamingApi, 'deleteSeriesWatchStreaming').mockResolvedValue(undefined);
    renderSection({ isAuthenticated: true, inWatchlist: true });
    expect(await screen.findByText('Subscribed')).toBeInTheDocument();
    expect(screen.getByText('Catalog inactive')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add Streaming' }));
    await waitFor(() => expect(screen.getByLabelText('Streaming platform')).toBeInTheDocument());
    await user.selectOptions(screen.getByLabelText('Streaming platform'), 'svc-2');
    expect(screen.queryByLabelText('Finish date')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Watch status'), 'watched');
    expect(screen.getByLabelText('Finish date')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Start date is required for this watch status.');
    await user.type(screen.getByLabelText('Start date'), '2026-12-01');
    await user.type(screen.getByLabelText('Finish date'), '2026-12-05');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(createSpy).toHaveBeenCalledWith(50, { streamingServiceId: 'svc-2', watchStatus: 'watched', startedAt: '2026-12-01', finishedAt: '2026-12-05' }, 'en');
    await user.click(screen.getByRole('button', { name: 'Edit OldStream' }));
    expect(screen.getByRole('option', { name: 'OldStream (Catalog inactive)' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(updateSpy).toHaveBeenCalledWith({ seriesId: 50, entryId: 'e-2' }, { streamingServiceId: 'svc-3', watchStatus: 'watched', startedAt: '2023-01-10', finishedAt: '2023-02-05' }, 'en');
    await user.click(screen.getByRole('button', { name: 'Delete Netflix' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(deleteSpy).toHaveBeenCalledWith(50, 'e-1', 'en');
  });
});
