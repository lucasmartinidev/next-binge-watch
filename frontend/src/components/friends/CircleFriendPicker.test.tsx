import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import type { FriendCircleSummary } from '@/types/friendCircle';
import type { FriendItem } from '@/types/friendship';
import { CircleFriendPicker } from './CircleFriendPicker';

const FRIENDS: FriendItem[] = [
  { userId: 'u1', username: 'alice', displayName: 'Alice', avatarColor: 'violet', friendsSince: '2026-12-01T00:00:00Z' },
  { userId: 'u2', username: 'bob', displayName: 'Bob', avatarColor: 'cyan', friendsSince: '2026-12-01T00:00:00Z' },
  { userId: 'u3', username: 'carol', displayName: null, avatarColor: null, friendsSince: '2026-12-01T00:00:00Z' },
];

const CIRCLES: FriendCircleSummary[] = [
  {
    id: 'c1', name: 'English Class', color: 'violet', description: null, memberCount: 2,
    memberUserIds: ['u1', 'u2'], members: [], createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
  },
];

describe('CircleFriendPicker (UT-04)', () => {
  it('filters by circle, bulk-selects and deselects snapshot user IDs without duplicates, and removes chips', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <I18nProvider>
        <CircleFriendPicker friends={FRIENDS} circles={CIRCLES} selectedUserIds={['u1']} onChangeSelectedUserIds={onChange} />
      </I18nProvider>,
    );
    await user.click(screen.getByRole('button', { name: /English Class \(2\)/i }));
    expect(screen.queryByText('@carol')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Select circle' }));
    expect(onChange).toHaveBeenCalledWith(['u1', 'u2']);
    rerender(
      <I18nProvider>
        <CircleFriendPicker friends={FRIENDS} circles={CIRCLES} selectedUserIds={['u1', 'u2']} onChangeSelectedUserIds={onChange} />
      </I18nProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Remove Alice' }));
    expect(onChange).toHaveBeenLastCalledWith(['u2']);
  });
});
