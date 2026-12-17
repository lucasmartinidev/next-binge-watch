import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/hooks/authContextValue';
import { FriendshipSummaryProvider } from '@/hooks/FriendshipSummaryContext';
import { SeriesShareSummaryProvider } from '@/hooks/SeriesShareSummaryContext';
import { I18nProvider } from '@/i18n/I18nContext';
import * as friendshipApi from '@/services/friendshipApi';
import * as seriesShareApi from '@/services/seriesShareApi';
import { AccountMenu } from './AccountMenu';
import { ErrorState } from '../common/ErrorState';
import { ApiStatusBadge } from './ApiStatusBadge';
import { FooterAttribution } from './FooterAttribution';
import { Header } from './Header';

vi.mock('@/services/preferencesService', () => ({
  getPreferences: vi.fn().mockResolvedValue({ locale: null, updatedAt: null }),
  updatePreferences: vi.fn().mockResolvedValue({ locale: 'pt-BR', updatedAt: '2026-11-24T00:00:00Z' }),
}));

vi.mock('@/services/healthService', () => ({
  checkApiHealth: vi.fn().mockResolvedValue(true),
}));

describe('Layout and common components (UT-13)', () => {
  it('renders ApiStatusBadge with accessible status text for online, offline, and checking', () => {
    const { rerender } = render(
      <I18nProvider>
        <ApiStatusBadge status="online" />
      </I18nProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(/API Online/i);
    rerender(
      <I18nProvider>
        <ApiStatusBadge status="offline" />
      </I18nProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(/API Offline/i);
    rerender(
      <I18nProvider>
        <ApiStatusBadge status="checking" />
      </I18nProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(/Checking API/i);
  });

  it('renders ErrorState alert and invokes onRetry callback', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <I18nProvider>
        <ErrorState message="Catalog unavailable" onRetry={onRetry} />
      </I18nProvider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Catalog unavailable');
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders Header language switcher and FooterAttribution TVmaze CC BY-SA link', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <MemoryRouter>
          <Header />
          <FooterAttribution />
        </MemoryRouter>
      </I18nProvider>,
    );
    const tvmazeLink = screen.getByRole('link', { name: 'TVmaze' });
    expect(tvmazeLink).toHaveAttribute('href', 'https://www.tvmaze.com');
    expect(document.documentElement.style.getPropertyValue('--app-header-height')).toMatch(/px$/);
    await user.click(screen.getByRole('button', { name: 'PT-BR' }));
    expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('UT-07: renders My Profile link inside Avatar dropdown pointing to /u/:username when authenticated', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    render(
      <AuthContext.Provider
        value={{
          user: { id: 'u1', username: 'lucas', email: 'l@e.com', role: 'USER', isActive: true, createdAt: '2026-01-01T00:00:00.000Z', displayName: 'Lucas M', avatarColor: 'emerald' },
          isAuthenticated: true,
          loading: false,
          login: vi.fn(),
          loginAsDev: vi.fn(),
          logout: vi.fn(),
          refreshSession: vi.fn(),
        }}
      >
        <I18nProvider>
          <MemoryRouter>
            <AccountMenu />
          </MemoryRouter>
        </I18nProvider>
      </AuthContext.Provider>,
    );
    await user.click(screen.getByTestId('account-menu-trigger'));
    expect(screen.getByRole('menuitem', { name: 'My Profile' })).toHaveAttribute('href', '/u/lucas');
  });

  it('UT-05: renders Friends nav link with discreet pending badge and aria-label without polling', async () => {
    localStorage.clear();
    const spy = vi.spyOn(friendshipApi, 'getFriendshipSummary').mockResolvedValue({ pendingIncomingCount: 2, friendsCount: 1 });
    render(
      <AuthContext.Provider
        value={{
          user: { id: 'u1', username: 'lucas', email: 'l@e.com', role: 'USER', isActive: true, createdAt: '2026-01-01T00:00:00.000Z' },
          isAuthenticated: true, loading: false, login: vi.fn(), loginAsDev: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
        }}
      >
        <I18nProvider>
          <MemoryRouter>
            <FriendshipSummaryProvider>
              <Header />
            </FriendshipSummaryProvider>
          </MemoryRouter>
        </I18nProvider>
      </AuthContext.Provider>,
    );
    const friendsLink = await screen.findByRole('link', { name: /Friends \(2 pending requests\)/i });
    expect(friendsLink).toHaveAttribute('href', '/friends');
    expect(friendsLink).toHaveTextContent('2');
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('UT-04: renders Shared nav link with unread badge and aria-label without polling', async () => {
    localStorage.clear();
    const fSpy = vi.spyOn(friendshipApi, 'getFriendshipSummary').mockResolvedValue({ pendingIncomingCount: 0, friendsCount: 1 });
    const sSpy = vi.spyOn(seriesShareApi, 'getSeriesShareSummary').mockResolvedValue({ unreadCount: 3 });
    render(
      <AuthContext.Provider
        value={{
          user: { id: 'u1', username: 'lucas', email: 'l@e.com', role: 'USER', isActive: true, createdAt: '2026-01-01T00:00:00.000Z' },
          isAuthenticated: true, loading: false, login: vi.fn(), loginAsDev: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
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
    const sharedLink = await screen.findByRole('link', { name: /Shared \(3 unread\)/i });
    expect(sharedLink).toHaveAttribute('href', '/shared');
    expect(sharedLink).toHaveTextContent('3');
    expect(sSpy).toHaveBeenCalledTimes(1);
    fSpy.mockRestore();
    sSpy.mockRestore();
  });
});
