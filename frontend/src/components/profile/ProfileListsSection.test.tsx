import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import { ProfileListsSection } from './ProfileListsSection';

const SAMPLE = {
  id: 'l1', isSystem: false, systemKey: null, entityType: 'series' as const, name: 'Sci-Fi',
  description: 'Space picks', icon: 'star' as const, color: 'cyan' as const, tags: [],
  itemCount: 2, visibility: 'friends' as const, sharedWithCount: 0, updatedAt: '2026-12-12T00:00:00Z',
};

describe('ProfileListsSection (UT-04)', () => {
  it('renders lists, owner visibility badge & share button, empty state, and error retry', () => {
    const onShare = vi.fn();
    const onRetry = vi.fn();
    const { rerender } = render(
      <I18nProvider>
        <MemoryRouter>
          <ProfileListsSection username="alice" isOwner lists={[SAMPLE]} loading={false} error={null} onRetry={onRetry} onShareList={onShare} />
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(screen.getByText('Sci-Fi')).toBeInTheDocument();
    expect(screen.getByText('Friends')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(onShare).toHaveBeenCalledWith(SAMPLE);

    rerender(
      <I18nProvider>
        <MemoryRouter>
          <ProfileListsSection username="alice" isOwner={false} lists={[]} loading={false} error="Boom" onRetry={onRetry} />
        </MemoryRouter>
      </I18nProvider>,
    );
    expect(screen.getByText('Boom')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });
});
