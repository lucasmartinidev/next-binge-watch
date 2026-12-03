import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CollaborationSelectionState } from '@/hooks/useCollaborationSelection';
import { I18nProvider } from '@/i18n/I18nContext';
import { CollaborationSelectionBar } from './CollaborationSelectionBar';

function makeState(overrides: Partial<CollaborationSelectionState> = {}): CollaborationSelectionState {
  return {
    isSelecting: false,
    selectedPeople: [],
    selectedCount: 0,
    maxPeople: 8,
    isAtLimit: false,
    limitAttempted: false,
    canStart: true,
    canExplore: false,
    isSelected: () => false,
    startSelection: vi.fn(),
    cancelSelection: vi.fn(),
    togglePerson: vi.fn(),
    ...overrides,
  };
}

describe('CollaborationSelectionBar (UT-07)', () => {
  afterEach(() => {
    window.localStorage.removeItem('nbw_locale');
  });

  it('renders disabled start trigger with hint when no people exist', () => {
    render(
      <I18nProvider>
        <CollaborationSelectionBar selection={makeState({ canStart: false })} onExplore={vi.fn()} />
      </I18nProvider>,
    );
    const startBtn = screen.getByRole('button', { name: 'Select for Collaborations' });
    expect(startBtn).toBeDisabled();
    expect(screen.getByText('At least 1 person is required to start selection.')).toBeInTheDocument();
  });

  it('renders active sticky toolbar with X / 8 counter, Explore gating, limit alert, and Cancel', () => {
    const cancelSelection = vi.fn();
    const onExplore = vi.fn();
    const { rerender } = render(
      <I18nProvider>
        <CollaborationSelectionBar selection={makeState({ isSelecting: true, selectedCount: 0, canExplore: false, cancelSelection })} onExplore={onExplore} />
      </I18nProvider>,
    );
    expect(screen.getAllByText('0 / 8 selected')[0]).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore Collaborations' })).toBeDisabled();

    rerender(
      <I18nProvider>
        <CollaborationSelectionBar selection={makeState({ isSelecting: true, selectedCount: 8, isAtLimit: true, limitAttempted: true, canExplore: true, cancelSelection })} onExplore={onExplore} />
      </I18nProvider>,
    );
    expect(screen.getByText('8 / 8 selected')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Maximum of 8 people reached. Deselect someone to pick another.');
    const exploreBtn = screen.getByRole('button', { name: 'Explore Collaborations' });
    expect(exploreBtn).toBeEnabled();
    fireEvent.click(exploreBtn);
    expect(onExplore).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(cancelSelection).toHaveBeenCalledTimes(1);

    const toolbar = screen.getByRole('region', { name: 'Select for Collaborations' });
    expect(toolbar.className).toContain('top-[calc(var(--app-header-height,4.5rem)+0.5rem)]');
    expect(toolbar.className).toContain('z-10');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(cancelSelection).toHaveBeenCalledTimes(2);

    rerender(
      <I18nProvider>
        <CollaborationSelectionBar selection={makeState({ isSelecting: false, wasCancelled: true })} onExplore={onExplore} />
      </I18nProvider>,
    );
    expect(screen.getByText('Selection mode cancelled.')).toBeInTheDocument();
  });

  it('localizes selection toolbar copy in pt-BR', () => {
    window.localStorage.setItem('nbw_locale', 'pt-BR');
    render(
      <I18nProvider>
        <CollaborationSelectionBar selection={makeState({ isSelecting: true, selectedCount: 2, canExplore: true })} onExplore={vi.fn()} />
      </I18nProvider>,
    );
    expect(screen.getAllByText('2 / 8 selecionadas')[0]).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explorar Colaborações' })).toBeEnabled();
  });
});
