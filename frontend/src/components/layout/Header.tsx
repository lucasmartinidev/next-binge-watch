import { Menu, Tv } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useFriendshipSummary } from '@/hooks/useFriendshipSummary';
import { useHeaderHeightVar } from '@/hooks/useHeaderHeightVar';
import { useI18n } from '@/hooks/useI18n';
import { useSeriesShareSummary } from '@/hooks/useSeriesShareSummary';
import { AccountMenu } from './AccountMenu';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileNavDrawer } from './MobileNavDrawer';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return `min-h-[40px] inline-flex items-center rounded-control px-3 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${
    isActive ? 'bg-ds-accent text-ds-ink shadow-neon' : 'text-ds-muted hover:bg-ds-elevated hover:text-ds-text'
  }`;
}

function BadgeNavLink({ to, label, ariaLabel, count }: { to: string; label: string; ariaLabel: string; count: number }) {
  return (
    <NavLink to={to} className={navLinkClass} aria-label={ariaLabel}>
      <span>{label}</span>
      {count > 0 ? <span className="ml-1.5 inline-flex min-w-[20px] items-center justify-center rounded-full bg-ds-accent-2 px-1.5 py-0.5 text-[11px] font-bold leading-none text-ds-text">{count}</span> : null}
    </NavLink>
  );
}

function DesktopNavLinks({ friendCount, shareCount }: { friendCount: number; shareCount: number }) {
  const { t } = useI18n();
  return (
    <div className="hidden items-center gap-1.5 md:flex">
      <NavLink to="/watchlist" className={navLinkClass}>{t('navWatchlist')}</NavLink>
      <NavLink to="/collaborations" className={navLinkClass}>{t('navCollaborations')}</NavLink>
      <BadgeNavLink to="/friends" label={t('navFriends')} count={friendCount} ariaLabel={friendCount > 0 ? t('navFriendsPendingBadge').replace('{count}', String(friendCount)) : t('navFriends')} />
      <BadgeNavLink to="/shared" label={t('navSharedWithMe')} count={shareCount} ariaLabel={shareCount > 0 ? t('navSharedUnreadBadge').replace('{count}', String(shareCount)) : t('navSharedWithMe')} />
    </div>
  );
}

function MobileMenuTrigger({ open, totalNotifications, onOpen }: { open: boolean; totalNotifications: number; onOpen: () => void }) {
  const { t } = useI18n();
  const label = totalNotifications > 0 ? t('navMenuOpenWithNotifications').replace('{count}', String(totalNotifications)) : t('navMenuOpenLabel');
  return (
    <button type="button" data-testid="mobile-menu-trigger" aria-expanded={open} aria-label={label} onClick={onOpen} className="relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-control border border-ds-border bg-ds-elevated/80 text-ds-text hover:border-ds-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent md:hidden">
      <Menu className="h-5 w-5" aria-hidden="true" />
      {totalNotifications > 0 ? <span data-testid="mobile-menu-dot" className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-ds-accent-2 ring-2 ring-ds-void" aria-hidden="true" /> : null}
    </button>
  );
}

function BrandLink() {
  const { t } = useI18n();
  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-2.5 rounded font-display text-lg font-bold tracking-wider text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ds-accent/50 bg-ds-accent/15 text-ds-accent shadow-neon">
        <Tv className="h-4 w-4" aria-hidden="true" />
      </span>
      <span>{t('appName')}</span>
    </Link>
  );
}

export function Header() {
  const { isAuthenticated } = useAuth();
  const { summary: friendSummary } = useFriendshipSummary();
  const { summary: shareSummary } = useSeriesShareSummary();
  const location = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const [drawerOpenPath, setDrawerOpenPath] = useState<string | null>(null);
  useHeaderHeightVar(headerRef);
  const drawerOpen = drawerOpenPath === location.pathname;
  const fCount = isAuthenticated ? friendSummary.pendingIncomingCount : 0;
  const sCount = isAuthenticated ? shareSummary.unreadCount : 0;
  return (
    <header ref={headerRef} className="z-20 border-b border-ds-accent/25 bg-ds-void/85 backdrop-blur-lg md:sticky md:top-0">
      <nav aria-label="Main navigation" className="mx-auto max-w-6xl px-4 py-3">
        <div data-testid="header-primary-row" className="flex items-center justify-between gap-3">
          <BrandLink />
          {isAuthenticated ? <DesktopNavLinks friendCount={fCount} shareCount={sCount} /> : null}
          <div className="hidden items-center gap-2 md:flex">
            {!isAuthenticated ? <LanguageSwitcher /> : null}
            <AccountMenu />
          </div>
          <MobileMenuTrigger open={drawerOpen} totalNotifications={fCount + sCount} onOpen={() => setDrawerOpenPath(location.pathname)} />
        </div>
      </nav>
      <MobileNavDrawer isOpen={drawerOpen} friendCount={fCount} shareCount={sCount} onClose={() => setDrawerOpenPath(null)} />
    </header>
  );
}
