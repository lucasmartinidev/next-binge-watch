import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/hooks/authContextValue';
import { I18nProvider } from '@/i18n/I18nContext';
import * as seriesService from '@/services/seriesService';
import * as watchlistService from '@/services/watchlistService';
import { SeriesProfileView } from './SeriesProfileView';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: 'pt-BR', updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'pt-BR', updatedAt: null }),
}));

vi.mock('@/services/seriesShareContextApi', () => ({
  getSeriesRecommendations: vi.fn().mockResolvedValue({ seriesId: 169, sent: [], received: [] }),
  getSeriesRecommendationCandidates: vi.fn().mockResolvedValue({ seriesId: 169, candidates: [] }),
}));

const MOCK_AUTH = {
  user: { id: 'u1', username: 'viewer', email: 'v@e.com', role: 'USER' as const, isActive: true, createdAt: '' },
  loading: false,
  isAuthenticated: true,
  login: vi.fn(),
  loginAsDev: vi.fn(),
  logout: vi.fn(),
  refreshSession: vi.fn(),
};

describe('SeriesProfileView (UT-12)', () => {
  beforeEach(() => {
    window.localStorage.setItem('nbw_locale', 'pt-BR');
  });

  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  const sampleProfile = {
    id: 169,
    name: 'Breaking Bad',
    localizedName: 'Breaking Bad: A Química do Mal',
    showType: 'Scripted',
    status: 'Ended',
    premiered: '2008-01-20',
    ended: '2013-09-29',
    genres: ['Drama', 'Crime'],
    rating: 9.2,
    networkName: 'AMC',
    imageUrl: null,
    summary: 'Chemistry teacher turns cook.',
    tvmazeUrl: 'https://www.tvmaze.com/shows/169/breaking-bad',
    cast: [{ personId: 14229, name: 'Bryan Cranston', imageUrl: null, characterName: 'Walter White' }],
    crew: [{ personId: 31870, name: 'Vince Gilligan', imageUrl: null, role: 'Creator' }],
    seasons: [
      {
        seasonNumber: 1,
        watchedCount: 0,
        totalCount: 2,
        allWatched: false,
        episodes: [
          { id: 101, season: 1, number: 1, name: 'Pilot', airdate: '2008-01-20', summary: 'First', watched: false },
          { id: 102, season: 1, number: 2, name: 'Cat', airdate: '2008-01-27', summary: null, watched: false },
        ],
      },
    ],
    tracking: {
      inWatchlist: false,
      status: null,
      watchedEpisodes: 0,
      totalEpisodes: 2,
      progressPercent: 0,
      nextEpisode: { id: 101, season: 1, number: 1, name: 'Pilot', airdate: '2008-01-20' },
    },
    lists: [{ id: 'p-watching', name: 'Watching', icon: 'play' as const, color: 'violet' as const, isSystem: true, systemKey: 'watching' as const }],
    partialData: true,
  };

  it('renders localized AKA, cast/crew links, TVmaze link, and toggles episodes/seasons', async () => {
    const user = userEvent.setup();
    vi.spyOn(seriesService, 'getSeriesProfile').mockResolvedValue(sampleProfile);
    vi.spyOn(watchlistService, 'addToWatchlist').mockResolvedValue({
      seriesId: 169,
      name: 'Breaking Bad',
      localizedName: 'Breaking Bad: A Química do Mal',
      imageUrl: null,
      status: 'want_to_watch',
      genres: ['Drama'],
      rating: 9.2,
      watchedEpisodes: 0,
      totalEpisodes: 2,
      progressPercent: 0,
      nextEpisode: null,
      tvmazeUrl: sampleProfile.tvmazeUrl,
      updatedAt: '2026-11-24T00:00:00Z',
    });
    vi.spyOn(watchlistService, 'toggleEpisodeWatched').mockResolvedValue({
      inWatchlist: true,
      status: 'watching',
      watchedEpisodes: 1,
      totalEpisodes: 2,
      progressPercent: 50,
      nextEpisode: { id: 102, season: 1, number: 2, name: 'Cat', airdate: '2008-01-27' },
    });
    vi.spyOn(watchlistService, 'toggleSeasonWatched').mockResolvedValue({
      inWatchlist: true,
      status: 'watched',
      watchedEpisodes: 2,
      totalEpisodes: 2,
      progressPercent: 100,
      nextEpisode: null,
    });
    const removeSpy = vi.spyOn(watchlistService, 'removeFromWatchlist').mockResolvedValue();

    render(
      <AuthContext.Provider value={MOCK_AUTH}>
        <I18nProvider>
          <MemoryRouter initialEntries={['/series/169']}>
            <Routes>
              <Route path="/series/:id" element={<SeriesProfileView />} />
            </Routes>
          </MemoryRouter>
        </I18nProvider>
      </AuthContext.Provider>,
    );

    expect(await screen.findByRole('heading', { name: 'Breaking Bad: A Química do Mal' })).toBeInTheDocument();
    expect(screen.getByText(/Breaking Bad$/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /bryan cranston/i })).toHaveAttribute('href', '/people/14229');
    expect(screen.getByRole('link', { name: /vince gilligan/i })).toHaveAttribute('href', '/people/31870');
    expect(screen.getByRole('link', { name: /tvmaze/i })).toHaveAttribute('href', sampleProfile.tvmazeUrl);
    expect(screen.getByRole('link', { name: 'Watching' })).toHaveAttribute('href', '/watchlist/p-watching');
    expect(screen.getByRole('button', { name: /gerenciar listas/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Status'), 'want_to_watch');
    await user.click(screen.getByRole('checkbox', { name: /S01E01/i }));
    expect(await screen.findByText('50%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /marcar temporada/i }));
    expect(await screen.findByText('100%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /remover da lista/i }));
    expect(removeSpy).toHaveBeenCalledWith(169, 'pt-BR');
  });

  it('refreshes badges on episode toggle and prompts confirmation when untracking series in custom lists (BUG-03, BUG-04)', async () => {
    const user = userEvent.setup();
    const withCustom = {
      ...sampleProfile,
      tracking: { ...sampleProfile.tracking, inWatchlist: true, status: 'want_to_watch' as const },
      lists: [
        { id: 'want_to_watch', name: 'Quero Assistir', icon: 'bookmark' as const, color: 'cyan' as const, isSystem: true, systemKey: 'want_to_watch' as const },
        { id: 'c1', name: 'Sci-Fi', icon: 'rocket' as const, color: 'violet' as const, isSystem: false, systemKey: null },
      ],
    };
    const afterToggle = {
      ...withCustom,
      tracking: { ...withCustom.tracking, status: 'watching' as const, watchedEpisodes: 1, progressPercent: 50 },
      lists: [
        { id: 'watching', name: 'Assistindo', icon: 'play' as const, color: 'amber' as const, isSystem: true, systemKey: 'watching' as const },
        { id: 'c1', name: 'Sci-Fi', icon: 'rocket' as const, color: 'violet' as const, isSystem: false, systemKey: null },
      ],
    };
    vi.spyOn(seriesService, 'getSeriesProfile').mockResolvedValueOnce(withCustom).mockResolvedValueOnce(afterToggle);
    vi.spyOn(watchlistService, 'toggleEpisodeWatched').mockResolvedValue(afterToggle.tracking);
    const removeSpy = vi.spyOn(watchlistService, 'removeFromWatchlist').mockResolvedValue();
    render(
      <AuthContext.Provider value={MOCK_AUTH}>
        <I18nProvider>
          <MemoryRouter initialEntries={['/series/169']}>
            <Routes><Route path="/series/:id" element={<SeriesProfileView />} /></Routes>
          </MemoryRouter>
        </I18nProvider>
      </AuthContext.Provider>,
    );
    expect(await screen.findByRole('link', { name: 'Quero Assistir' })).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /S01E01/i }));
    expect(await screen.findByRole('link', { name: 'Assistindo' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /remover da lista/i }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(removeSpy).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /confirmar/i }));
    expect(removeSpy).toHaveBeenCalledWith(169, 'pt-BR');
  });

  it('IT-02: hides selection controls for visitors and disables start trigger when 0 people exist', async () => {
    vi.spyOn(seriesService, 'getSeriesProfile').mockResolvedValue({ ...sampleProfile, cast: [], crew: [] });
    const visitorAuth = { ...MOCK_AUTH, user: null, isAuthenticated: false };
    const { unmount } = render(
      <AuthContext.Provider value={visitorAuth}>
        <I18nProvider>
          <MemoryRouter initialEntries={['/series/169']}>
            <Routes><Route path="/series/:id" element={<SeriesProfileView />} /></Routes>
          </MemoryRouter>
        </I18nProvider>
      </AuthContext.Provider>,
    );
    expect(await screen.findByRole('heading', { name: 'Breaking Bad: A Química do Mal' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Selecionar para Colaborações' })).not.toBeInTheDocument();
    unmount();

    render(
      <AuthContext.Provider value={MOCK_AUTH}>
        <I18nProvider>
          <MemoryRouter initialEntries={['/series/169']}>
            <Routes><Route path="/series/:id" element={<SeriesProfileView />} /></Routes>
          </MemoryRouter>
        </I18nProvider>
      </AuthContext.Provider>,
    );
    const startBtn = await screen.findByRole('button', { name: 'Selecionar para Colaborações' });
    expect(startBtn).toBeDisabled();
  });

  it('IT-03: unifies Cast & Crew selection with deduplication, enforces 8-person cap, and navigates to /collaborations', async () => {
    const user = userEvent.setup();
    const cast = Array.from({ length: 8 }, (_, idx) => ({
      personId: idx + 1, name: `Actor ${idx + 1}`, imageUrl: null, characterName: `Role ${idx + 1}`,
    }));
    const crew = [
      { personId: 1, name: 'Actor 1', imageUrl: null, role: 'Producer' },
      { personId: 9, name: 'Director 9', imageUrl: null, role: 'Director' },
    ];
    vi.spyOn(seriesService, 'getSeriesProfile').mockResolvedValue({ ...sampleProfile, cast, crew });
    function LocationProbe() {
      const loc = useLocation();
      const state = loc.state as { preselectedPeople?: { id: number }[] } | null;
      return <p data-testid="collab-handoff">{`${loc.pathname}${loc.search}|${(state?.preselectedPeople ?? []).map((p) => p.id).join(',')}`}</p>;
    }
    render(
      <AuthContext.Provider value={MOCK_AUTH}>
        <I18nProvider>
          <MemoryRouter initialEntries={['/series/169']}>
            <Routes>
              <Route path="/series/:id" element={<SeriesProfileView />} />
              <Route path="/collaborations" element={<LocationProbe />} />
            </Routes>
          </MemoryRouter>
        </I18nProvider>
      </AuthContext.Provider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Selecionar para Colaborações' }));
    const exploreBtn = screen.getByRole('button', { name: 'Explorar Colaborações' });
    expect(exploreBtn).toBeDisabled();

    const actor1Cards = screen.getAllByRole('button', { name: 'Selecionar Actor 1 para colaborações' });
    expect(actor1Cards).toHaveLength(2);
    await user.click(actor1Cards[0]);
    expect(actor1Cards[0]).toHaveAttribute('aria-pressed', 'true');
    expect(actor1Cards[1]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByText('1 / 8 selecionadas')[0]).toBeInTheDocument();
    expect(exploreBtn).toBeEnabled();

    for (let id = 2; id <= 8; id += 1) {
      await user.click(screen.getByRole('button', { name: `Selecionar Actor ${id} para colaborações` }));
    }
    expect(screen.getAllByText('8 / 8 selecionadas')[0]).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Selecionar Director 9 para colaborações' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Limite máximo de 8 pessoas atingido.');
    expect(screen.getAllByText('8 / 8 selecionadas')[0]).toBeInTheDocument();

    await user.click(exploreBtn);
    expect(await screen.findByTestId('collab-handoff')).toHaveTextContent('/collaborations?personIds=1,2,3,4,5,6,7,8|1,2,3,4,5,6,7,8');
  });
});
