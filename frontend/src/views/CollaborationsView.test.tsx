import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as collaborationService from '@/services/collaborationService';
import * as listService from '@/services/listService';
import * as personService from '@/services/personService';
import { CollaborationsView } from './CollaborationsView';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
}));

describe('CollaborationsView (UT-11)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(listService, 'getLists').mockResolvedValue({
      primaryLists: [
        { id: 'want_to_watch', isSystem: true, systemKey: 'want_to_watch', entityType: 'series', name: 'Want to Watch', description: null, icon: 'bookmark', color: 'cyan', tags: [], itemCount: 0, updatedAt: '' },
        { id: 'watched', isSystem: true, systemKey: 'watched', entityType: 'series', name: 'Watched', description: null, icon: 'check-circle', color: 'emerald', tags: [], itemCount: 1, updatedAt: '' },
      ],
      customLists: [
        { id: 'c-scifi', isSystem: false, systemKey: null, entityType: 'series', name: 'Sci-Fi Favorites', description: null, icon: 'rocket', color: 'violet', tags: [], itemCount: 1, updatedAt: '' },
      ],
      availableTags: [],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders grouped full/partial results, partial warning, list filters, and in-place quick list modal', async () => {
    vi.spyOn(collaborationService, 'suggestCollaborationPeople')
      .mockResolvedValueOnce({
        query: 'bryan',
        total: 1,
        items: [{ id: 1, name: 'Bryan Cranston', imageUrl: null, country: 'United States', tvmazeUrl: 'https://tvmaze.com/p/1', lists: [] }],
      })
      .mockResolvedValueOnce({
        query: 'aaron',
        total: 1,
        items: [{ id: 2, name: 'Aaron Paul', imageUrl: null, country: 'United States', tvmazeUrl: 'https://tvmaze.com/p/2', lists: [] }],
      });
    vi.spyOn(collaborationService, 'searchCollaborations').mockResolvedValue({
      selectedPeople: [
        { id: 1, name: 'Bryan Cranston', imageUrl: null, country: 'United States', tvmazeUrl: 'https://tvmaze.com/p/1' },
        { id: 2, name: 'Aaron Paul', imageUrl: null, country: 'United States', tvmazeUrl: 'https://tvmaze.com/p/2' },
      ],
      total: 2,
      partialData: true,
      failedPersonIds: [2],
      items: [
        {
          seriesId: 169, seriesName: 'Breaking Bad', imageUrl: null, premieredYear: '2008', rating: 9.3, genres: ['Drama'],
          tvmazeUrl: 'https://tvmaze.com/s/169', matchCount: 2, totalSelected: 2, isFullMatch: true,
          contributors: [
            { personId: 1, personName: 'Bryan Cranston', imageUrl: null, credits: [{ creditType: 'cast', role: 'Walter White' }] },
            { personId: 2, personName: 'Aaron Paul', imageUrl: null, credits: [{ creditType: 'cast', role: 'Jesse Pinkman' }] },
          ],
          lists: [{ id: 'watched', name: 'Watched', icon: 'check-circle', color: 'emerald', isSystem: true, systemKey: 'watched' }],
        },
        {
          seriesId: 618, seriesName: 'Better Call Saul', imageUrl: null, premieredYear: '2015', rating: 8.8, genres: ['Drama'],
          tvmazeUrl: 'https://tvmaze.com/s/618', matchCount: 2, totalSelected: 3, isFullMatch: false,
          contributors: [
            { personId: 2, personName: 'Aaron Paul', imageUrl: null, credits: [{ creditType: 'cast', role: 'Jesse Pinkman' }] },
          ],
          lists: [],
        },
      ],
    });
    vi.spyOn(listService, 'updateSeriesLists').mockResolvedValue({
      seriesId: 618,
      tracking: { primaryStatus: 'want_to_watch', customListIds: [] } as never,
      lists: [{ id: 'want_to_watch', name: 'Want to Watch', icon: 'bookmark', color: 'cyan', isSystem: true, systemKey: 'want_to_watch' }],
    });

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/collaborations']}>
          <Routes>
            <Route path="/collaborations" element={<CollaborationsView />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );

    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'bryan' } });
    await waitFor(() => expect(screen.getByText('Bryan Cranston')).toBeInTheDocument());
    fireEvent.mouseDown(screen.getByRole('option'));

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'aaron' } });
    await waitFor(() => expect(screen.getByText('Aaron Paul')).toBeInTheDocument());
    fireEvent.mouseDown(screen.getByRole('option'));

    fireEvent.click(screen.getByRole('button', { name: 'Search Collaborations' }));
    expect(await screen.findByText('Breaking Bad')).toBeInTheDocument();
    expect(screen.getByText('Better Call Saul')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/some cast or crew credits could not be loaded/i);
    expect(screen.getByText(/Cast: Walter White/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Not in my lists (1)' }));
    expect(screen.queryByText('Breaking Bad')).not.toBeInTheDocument();
    expect(screen.getByText('Better Call Saul')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Manage lists' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(listService.updateSeriesLists).toHaveBeenCalledWith(618, { primaryStatus: null, customListIds: [] }, 'en'));
    expect(await screen.findByText('No titles match this list filter')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'In my lists (2)' }));
    expect(screen.getByText('Want to Watch')).toBeInTheDocument();
  });

  it('renders empty state when selected people share no series', async () => {
    vi.spyOn(collaborationService, 'searchCollaborations').mockResolvedValue({
      selectedPeople: [
        { id: 1, name: 'Person 1', imageUrl: null, country: null, tvmazeUrl: 'https://tvmaze.com/p/1' },
        { id: 2, name: 'Person 2', imageUrl: null, country: null, tvmazeUrl: 'https://tvmaze.com/p/2' },
      ],
      total: 0,
      partialData: false,
      failedPersonIds: [],
      items: [],
    });

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={[{
          pathname: '/collaborations',
          state: { preselectedPerson: { id: 1, name: 'Person 1', imageUrl: null, country: null, tvmazeUrl: 'https://tvmaze.com/p/1' } },
        }]}>
          <Routes>
            <Route path="/collaborations" element={<CollaborationsView />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );

    vi.spyOn(collaborationService, 'suggestCollaborationPeople').mockResolvedValue({
      query: 'person',
      total: 1,
      items: [{ id: 2, name: 'Person 2', imageUrl: null, country: null, tvmazeUrl: 'https://tvmaze.com/p/2', lists: [] }],
    });
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'person' } });
    await waitFor(() => expect(screen.getByRole('option')).toBeInTheDocument());
    fireEvent.mouseDown(screen.getByRole('option'));

    fireEvent.click(screen.getByRole('button', { name: 'Search Collaborations' }));
    expect(await screen.findByText('No collaborations found')).toBeInTheDocument();
  });

  it('IT-05: handles 1-person and multi-person handoff without auto-search and hydrates deep-link URLs on reload', async () => {
    const searchSpy = vi.spyOn(collaborationService, 'searchCollaborations');
    const profileSpy = vi.spyOn(personService, 'getPersonProfile').mockImplementation(async ({ id }) => ({
      id, name: `Hydrated ${id}`, imageUrl: null, country: 'US', birthday: null, deathday: null,
      gender: null, tvmazeUrl: `https://tvmaze.com/p/${id}`, lists: [], castCredits: [], crewCredits: [], partialData: false,
    }));
    const { unmount } = render(
      <I18nProvider>
        <MemoryRouter initialEntries={[{
          pathname: '/collaborations',
          search: '?personIds=11',
          state: { preselectedPeople: [{ id: 11, name: 'Solo Person', imageUrl: null, country: null, tvmazeUrl: '' }] },
        }]}>
          <Routes><Route path="/collaborations" element={<CollaborationsView />} /></Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(screen.getByText('Solo Person')).toBeInTheDocument();
    expect(screen.getByText('1 / 8 selected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search Collaborations' })).toBeDisabled();
    expect(searchSpy).not.toHaveBeenCalled();
    expect(profileSpy).not.toHaveBeenCalled();
    unmount();

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/collaborations?personIds=1,2,2,3,4,5,6,7,8,9']}>
          <Routes><Route path="/collaborations" element={<CollaborationsView />} /></Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    await waitFor(() => expect(screen.getByText('8 / 8 selected')).toBeInTheDocument());
    expect(profileSpy).toHaveBeenCalledTimes(8);
    expect(screen.getByRole('button', { name: 'Search Collaborations' })).toBeEnabled();
    expect(searchSpy).not.toHaveBeenCalled();
  });
});
