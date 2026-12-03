import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as collaborationService from '@/services/collaborationService';
import type { CollaborationPersonSummary } from '@/types/collaboration';
import { PersonSearchCombobox } from './PersonSearchCombobox';
import { SelectedPeopleTray } from './SelectedPeopleTray';

function makePerson(id: number, name = `Person ${id}`): CollaborationPersonSummary {
  return { id, name, imageUrl: null, country: 'United States', tvmazeUrl: `https://tvmaze.com/people/${id}` };
}

describe('PersonSearchCombobox & SelectedPeopleTray (UT-10)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('displays photo, name, country, custom_list_people tags, and supports keyboard selection', async () => {
    vi.spyOn(collaborationService, 'suggestCollaborationPeople').mockResolvedValue({
      query: 'bryan',
      total: 2,
      items: [
        {
          id: 1,
          name: 'Bryan Cranston',
          imageUrl: 'https://img/bryan.jpg',
          country: 'United States',
          tvmazeUrl: 'https://tvmaze.com/people/1',
          lists: [{ id: 'pl-1', name: 'Favorite Actors', icon: 'star', color: 'amber', isSystem: false, systemKey: null }],
        },
        {
          id: 2,
          name: 'Aaron Paul',
          imageUrl: null,
          country: null,
          tvmazeUrl: 'https://tvmaze.com/people/2',
          lists: [],
        },
      ],
    });
    const onSelect = vi.fn();
    render(
      <I18nProvider>
        <PersonSearchCombobox selectedIds={[1]} isAtLimit={false} onSelectPerson={onSelect} />
      </I18nProvider>,
    );
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'bryan' } });

    await waitFor(() => expect(screen.getByRole('listbox')).toBeInTheDocument());
    expect(screen.getByRole('listbox').parentElement).toHaveClass('bg-slate-950');
    expect(screen.getByAltText('Bryan Cranston')).toHaveAttribute('src', 'https://img/bryan.jpg');
    expect(screen.getByText('United States')).toBeInTheDocument();
    expect(screen.getByText('Favorite Actors')).toBeInTheDocument();
    expect(screen.getByText('Already selected')).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 2, name: 'Aaron Paul' }));
  });

  it('renders 8-person limit notice and gates Search button below 2 people in SelectedPeopleTray', () => {
    const onRemove = vi.fn();
    const onClearAll = vi.fn();
    const onSearch = vi.fn();
    const { rerender } = render(
      <I18nProvider>
        <PersonSearchCombobox selectedIds={[1, 2, 3, 4, 5, 6, 7, 8]} isAtLimit={true} onSelectPerson={vi.fn()} />
        <SelectedPeopleTray selectedPeople={[makePerson(1)]} canSearch={false} loading={false} onRemove={onRemove} onClearAll={onClearAll} onSearch={onSearch} />
      </I18nProvider>,
    );
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByText('Maximum of 8 people reached. Remove someone to add another.')).toBeInTheDocument();
    expect(screen.getByText('1 / 8 selected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search Collaborations' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Person 1' }));
    expect(onRemove).toHaveBeenCalledWith(1);

    rerender(
      <I18nProvider>
        <SelectedPeopleTray selectedPeople={[makePerson(1), makePerson(2)]} canSearch={true} loading={false} onRemove={onRemove} onClearAll={onClearAll} onSearch={onSearch} />
      </I18nProvider>,
    );
    const searchBtn = screen.getByRole('button', { name: 'Search Collaborations' });
    expect(searchBtn).toBeEnabled();
    fireEvent.click(searchBtn);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
});
