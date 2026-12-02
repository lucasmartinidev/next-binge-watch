import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as listService from '@/services/listService';
import { ListDetailView } from './ListDetailView';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'en', updatedAt: null }),
}));

describe('ListDetailView (UT-08)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders person list detail items with badges and removes an item', async () => {
    const user = userEvent.setup();
    vi.spyOn(listService, 'getListDetail').mockResolvedValue({
      list: {
        id: 'c-people',
        isSystem: false,
        systemKey: null,
        entityType: 'person',
        name: 'Top Actors',
        description: 'Favorite cast',
        icon: 'users',
        color: 'pink',
        tags: ['actors'],
        itemCount: 1,
        updatedAt: '',
      },
      items: [
        {
          personId: 14229,
          name: 'Bryan Cranston',
          imageUrl: null,
          country: 'United States',
          tvmazeUrl: 'https://www.tvmaze.com/people/14229/bryan-cranston',
          addedAt: '',
          lists: [{ id: 'c-people', name: 'Top Actors', icon: 'users', color: 'pink', isSystem: false, systemKey: null }],
        },
      ],
    });
    const removeSpy = vi.spyOn(listService, 'removeListItem').mockResolvedValue(undefined);
    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/watchlist/c-people']}>
          <Routes>
            <Route path="/watchlist/:listId" element={<ListDetailView />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(await screen.findByRole('heading', { name: 'Top Actors' })).toBeInTheDocument();
    expect(screen.getByText('People')).toBeInTheDocument();
    expect(screen.getByText('#actors')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Bryan Cranston' })[0]).toHaveAttribute('href', '/people/14229');
    expect(screen.getByRole('link', { name: 'Top Actors' })).toHaveAttribute('href', '/watchlist/c-people');
    await user.click(screen.getByRole('button', { name: /remove from list bryan cranston/i }));
    expect(removeSpy).toHaveBeenCalledWith('c-people', 14229, 'en');
  });

  it('IT-04: disables selection on empty people list, hides Remove during selection, supports Cancel and handoff', async () => {
    const user = userEvent.setup();
    const baseList = {
      id: 'c-people', isSystem: false, systemKey: null, entityType: 'person' as const,
      name: 'Top Actors', description: null, icon: 'users' as const, color: 'pink' as const, tags: [], itemCount: 0, updatedAt: '',
    };
    const personItems = [1, 2, 3].map((id) => ({
      personId: id, name: `Person ${id}`, imageUrl: null, country: 'US', tvmazeUrl: `https://tvmaze.com/p/${id}`, addedAt: '', lists: [],
    }));
    vi.spyOn(listService, 'getListDetail')
      .mockResolvedValueOnce({ list: baseList, items: [] })
      .mockResolvedValueOnce({ list: { ...baseList, itemCount: 3 }, items: personItems });

    const { unmount } = render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/watchlist/c-people']}>
          <Routes><Route path="/watchlist/:listId" element={<ListDetailView />} /></Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(await screen.findByRole('button', { name: 'Select for Collaborations' })).toBeDisabled();
    unmount();

    function LocationProbe() {
      const loc = useLocation();
      const state = loc.state as { preselectedPeople?: { id: number }[] } | null;
      return <p data-testid="collab-handoff">{`${loc.pathname}${loc.search}|${(state?.preselectedPeople ?? []).map((p) => p.id).join(',')}`}</p>;
    }
    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/watchlist/c-people']}>
          <Routes>
            <Route path="/watchlist/:listId" element={<ListDetailView />} />
            <Route path="/collaborations" element={<LocationProbe />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Select for Collaborations' }));
    expect(screen.queryByRole('button', { name: /remove from list/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Select Person 1 for collaborations' }));
    expect(screen.getByRole('button', { name: 'Explore Collaborations' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Remove from list Person 1' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Select for Collaborations' }));
    await user.click(screen.getByRole('button', { name: 'Select Person 2 for collaborations' }));
    await user.click(screen.getByRole('button', { name: 'Select Person 3 for collaborations' }));
    await user.click(screen.getByRole('button', { name: 'Explore Collaborations' }));
    expect(await screen.findByTestId('collab-handoff')).toHaveTextContent('/collaborations?personIds=2,3|2,3');
  });
});
