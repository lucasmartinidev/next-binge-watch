import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as sharedListApi from '@/services/sharedListApi';
import { SharedWithMeView } from './SharedWithMeView';

const ALICE = { userId: 'u1', username: 'alice', displayName: 'Alice', avatarColor: 'cyan' as const };
const BOB = { userId: 'u2', username: 'bob', displayName: 'Bob', avatarColor: 'violet' as const };

function renderHub() {
  return render(
    <I18nProvider>
      <MemoryRouter>
        <SharedWithMeView />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('SharedWithMeView (UT-04)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('filters shared lists by search and owner, and confirms leaving share', async () => {
    vi.spyOn(sharedListApi, 'getSharedWithMeLists').mockResolvedValue([
      { listId: 'l1', isSystem: false, systemKey: null, entityType: 'series', name: 'Sci-Fi Picks', description: null, icon: 'star', color: 'cyan', itemCount: 3, sharedAt: '2026-12-12T00:00:00Z', owner: ALICE },
      { listId: 'l2', isSystem: false, systemKey: null, entityType: 'person', name: 'Directors', description: null, icon: 'users', color: 'pink', itemCount: 2, sharedAt: '2026-12-12T00:00:00Z', owner: BOB },
    ]);
    const leaveSpy = vi.spyOn(sharedListApi, 'leaveSharedList').mockResolvedValue();
    renderHub();
    expect(await screen.findByText('Sci-Fi Picks')).toBeInTheDocument();
    expect(screen.getByText('Directors')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Filter shared lists by name or friend...')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nomatch-xyz' } });
    expect(screen.getByRole('status')).toHaveTextContent('No shared lists match your filter.');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Sci-Fi' } });
    expect(screen.queryByText('Directors')).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Leave share' })[0]);
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(leaveSpy).toHaveBeenCalledWith('l1', 'en'));
    await waitFor(() => expect(screen.queryByText('Sci-Fi Picks')).not.toBeInTheDocument());
  });
});
