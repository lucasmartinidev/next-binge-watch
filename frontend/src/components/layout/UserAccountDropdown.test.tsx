import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/hooks/authContextValue';
import { FriendshipSummaryProvider } from '@/hooks/FriendshipSummaryContext';
import { SeriesShareSummaryProvider } from '@/hooks/SeriesShareSummaryContext';
import { I18nProvider } from '@/i18n/I18nContext';
import * as friendshipApi from '@/services/friendshipApi';
import * as seriesShareApi from '@/services/seriesShareApi';
import type { AuthUser } from '@/types/auth';
import { Header } from './Header';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: null, updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'pt-BR', updatedAt: '2026-11-24T00:00:00Z' }),
}));

function renderHeader(user: AuthUser | null, logout = vi.fn().mockResolvedValue(undefined)) {
  localStorage.clear();
  return render(
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading: false,
        login: vi.fn(),
        loginAsDev: vi.fn(),
        logout,
        refreshSession: vi.fn(),
      }}
    >
      <I18nProvider>
        <MemoryRouter>
          <FriendshipSummaryProvider>
            <SeriesShareSummaryProvider>
              <Header />
            </SeriesShareSummaryProvider>
          </FriendshipSummaryProvider>
        </MemoryRouter>
      </I18nProvider>
    </AuthContext.Provider>,
  );
}

const REGULAR_USER: AuthUser = {
  id: 'u1',
  username: 'alice',
  email: 'a@example.com',
  role: 'USER',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  displayName: 'Alice Silva',
  avatarColor: 'violet',
};

const ADMIN_USER: AuthUser = {
  ...REGULAR_USER,
  id: 'u2',
  username: 'admin',
  role: 'ADMIN',
  displayName: 'Admin Boss',
  avatarColor: 'amber',
};

describe('Header Avatar Dropdown and Mobile Drawer', () => {
  it('opens Avatar Dropdown for USER without Admin links and closes on Escape and outside click', async () => {
    vi.spyOn(friendshipApi, 'getFriendshipSummary').mockResolvedValue({ pendingIncomingCount: 0, friendsCount: 0 });
    vi.spyOn(seriesShareApi, 'getSeriesShareSummary').mockResolvedValue({ unreadCount: 0 });
    const user = userEvent.setup();
    renderHeader(REGULAR_USER);
    const trigger = screen.getByTestId('account-menu-trigger');
    expect(trigger).toHaveTextContent('Alice Silva');
    expect(trigger).not.toHaveTextContent('USER');
    await user.click(trigger);
    const menu = screen.getByRole('menu');
    expect(menu.className).toContain('bg-[#0d1324]');
    expect(within(menu).getByRole('menuitem', { name: 'My Profile' })).toHaveAttribute('href', '/u/alice');
    expect(within(menu).getByRole('menuitem', { name: 'Subscriptions' })).toHaveAttribute('href', '/subscriptions');
    expect(within(menu).getByRole('menuitem', { name: 'Change Password' })).toHaveAttribute('href', '/account/password');
    expect(within(menu).queryByRole('menuitem', { name: 'Users' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await user.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.click(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows Administration section for ADMIN and supports inline language switch and Sign Out', async () => {
    vi.spyOn(friendshipApi, 'getFriendshipSummary').mockResolvedValue({ pendingIncomingCount: 0, friendsCount: 0 });
    vi.spyOn(seriesShareApi, 'getSeriesShareSummary').mockResolvedValue({ unreadCount: 0 });
    const logout = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderHeader(ADMIN_USER, logout);
    await user.click(screen.getByTestId('account-menu-trigger'));
    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Users' })).toHaveAttribute('href', '/admin/users');
    expect(within(menu).getByRole('menuitem', { name: 'Streaming Services' })).toHaveAttribute('href', '/admin/streaming-services');
    await user.click(within(menu).getByRole('button', { name: 'PT-BR' }));
    expect(within(menu).getByRole('menuitem', { name: 'Meu Perfil' })).toBeInTheDocument();
    await user.click(within(menu).getByRole('menuitem', { name: 'Sair' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('renders mobile hamburger dot with pending/unread counts and opens grouped portal drawer', async () => {
    vi.spyOn(friendshipApi, 'getFriendshipSummary').mockResolvedValue({ pendingIncomingCount: 2, friendsCount: 1 });
    vi.spyOn(seriesShareApi, 'getSeriesShareSummary').mockResolvedValue({ unreadCount: 1 });
    const logout = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderHeader(ADMIN_USER, logout);
    const dot = await screen.findByTestId('mobile-menu-dot');
    expect(dot).toBeInTheDocument();
    expect(dot.className).toContain('bg-rose-500');
    await user.click(screen.getByTestId('mobile-menu-trigger'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Admin Boss')).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: /Users/i })).toHaveAttribute('href', '/admin/users');
    expect(within(dialog).getByRole('link', { name: /My Profile/i })).toHaveAttribute('href', '/u/alice'.replace('alice', 'admin'));
    await user.click(within(dialog).getByRole('button', { name: /Sign Out/i }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('renders guest MobileNavDrawer with Sign In link and closes via close button', async () => {
    const user = userEvent.setup();
    renderHeader(null);
    expect(screen.queryByTestId('mobile-menu-dot')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('mobile-menu-trigger'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: /Sign In/i })).toHaveAttribute('href', '/login');
    await user.click(within(dialog).getByRole('button', { name: /Close menu/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
