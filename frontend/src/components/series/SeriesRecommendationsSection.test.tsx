import type { ReactElement } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as api from '@/services/seriesShareContextApi';
import { SeriesRecommendationsSection } from './SeriesRecommendationsSection';

vi.mock('@/services/seriesShareContextApi');

function renderWithProviders(ui: ReactElement, locale: 'en' | 'pt-BR' = 'en') {
  window.localStorage.setItem('nbw_locale', locale);
  return render(
    <MemoryRouter>
      <I18nProvider>{ui}</I18nProvider>
    </MemoryRouter>,
  );
}

describe('SeriesRecommendationsSection (UT-05)', () => {
  it('renders nothing and makes zero API calls when unauthenticated', () => {
    const spy = vi.mocked(api.getSeriesRecommendations);
    spy.mockClear();
    const { container } = renderWithProviders(
      <SeriesRecommendationsSection seriesId={169} isAuthenticated={false} onOpenShare={vi.fn()} onResendFriend={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it('renders sent progress bar with milestone, private progress badge, received notice, and resend trigger', async () => {
    const onResend = vi.fn();
    vi.mocked(api.getSeriesRecommendations).mockResolvedValue({
      seriesId: 169,
      sent: [
        {
          shareId: 's-1', recipient: { userId: 'u-bob', username: 'bob', displayName: 'Bob', avatarColor: 'emerald' },
          note: 'Wait for S2!', sharedAt: '2026-12-18T14:20:00.000Z', progressHidden: false,
          watchStatus: 'watching', watchedEpisodes: 12, totalEpisodes: 28, progressPercent: 43,
          furthestWatchedEpisode: { season: 2, number: 4 },
        },
        {
          shareId: 's-2', recipient: { userId: 'u-dora', username: 'dora', displayName: null, avatarColor: null },
          note: null, sharedAt: '2026-12-17T10:00:00.000Z', progressHidden: true,
          watchStatus: null, watchedEpisodes: null, totalEpisodes: null, progressPercent: null,
          furthestWatchedEpisode: null,
        },
      ],
      received: [
        {
          shareId: 'r-1', sender: { userId: 'u-carol', username: 'carol', displayName: 'Carol', avatarColor: 'cyan' },
          note: 'Must watch!', sharedAt: '2026-12-15T10:00:00.000Z', isRead: true,
        },
      ],
    });
    renderWithProviders(
      <SeriesRecommendationsSection seriesId={169} isAuthenticated onOpenShare={vi.fn()} onResendFriend={onResend} />,
    );
    await waitFor(() => expect(screen.getByText('Bob')).toBeInTheDocument());
    expect(screen.getByText(/43% · 12\/28 eps · up to S2E04/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '43');
    expect(screen.getByText('Private progress')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
    expect(screen.getByText(/Must watch!/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Update note \/ Resend/i })[0]);
    expect(onResend).toHaveBeenCalledTimes(1);
    const firstRow = screen.getAllByRole('listitem').find((el) => el.textContent?.includes('Bob'));
    expect(firstRow?.firstElementChild?.className).toContain('flex-col');
    expect(firstRow?.firstElementChild?.className).toContain('sm:flex-row');
  });

  it('formats milestone as T#E# in pt-BR', async () => {
    vi.mocked(api.getSeriesRecommendations).mockResolvedValue({
      seriesId: 169,
      sent: [{
        shareId: 's-1', recipient: { userId: 'u-bob', username: 'bob', displayName: 'Bob', avatarColor: 'emerald' },
        note: null, sharedAt: '2026-12-18T14:20:00.000Z', progressHidden: false,
        watchStatus: 'watching', watchedEpisodes: 12, totalEpisodes: 28, progressPercent: 43,
        furthestWatchedEpisode: { season: 2, number: 4 },
      }],
      received: [],
    });
    renderWithProviders(
      <SeriesRecommendationsSection seriesId={169} isAuthenticated onOpenShare={vi.fn()} onResendFriend={vi.fn()} />,
      'pt-BR',
    );
    await waitFor(() => expect(screen.getByText(/até T2E04/)).toBeInTheDocument());
  });
});
