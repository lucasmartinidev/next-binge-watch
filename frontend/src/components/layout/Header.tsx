import { Tv } from 'lucide-react';
import { useEffect, useRef, type RefObject } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useFriendshipSummary } from '@/hooks/useFriendshipSummary';
import { useI18n } from '@/hooks/useI18n';
import { useSeriesShareSummary } from '@/hooks/useSeriesShareSummary';
import { AccountMenu } from './AccountMenu';
import { LanguageSwitcher } from './LanguageSwitcher';

function useHeaderHeightVar(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => document.documentElement.style.setProperty('--app-header-height', `${el.getBoundingClientRect().height}px`);
    sync();
    window.addEventListener('resize', sync);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    observer?.observe(el);
    return () => {
      window.removeEventListener('resize', sync);
      observer?.disconnect();
    };
  }, [ref]);
}

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return `min-h-[40px] inline-flex items-center rounded-control px-3 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${
    isActive
      ? 'bg-ds-accent text-ds-ink shadow-neon'
      : 'text-ds-muted hover:bg-ds-elevated hover:text-ds-text'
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

function PrimaryLinks({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { t } = useI18n();
  const { summary: friendSummary } = useFriendshipSummary();
  const { summary: shareSummary } = useSeriesShareSummary();
  const fCount = friendSummary.pendingIncomingCount;
  const sCount = shareSummary.unreadCount;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <NavLink to="/" end className={navLinkClass}>{t('navHome')}</NavLink>
      {isAuthenticated ? <NavLink to="/watchlist" className={navLinkClass}>{t('navWatchlist')}</NavLink> : null}
      {isAuthenticated ? <NavLink to="/collaborations" className={navLinkClass}>{t('navCollaborations')}</NavLink> : null}
      {isAuthenticated ? <NavLink to="/subscriptions" className={navLinkClass}>{t('navSubscriptions')}</NavLink> : null}
      {isAuthenticated ? <BadgeNavLink to="/friends" label={t('navFriends')} count={fCount} ariaLabel={fCount > 0 ? t('navFriendsPendingBadge').replace('{count}', String(fCount)) : t('navFriends')} /> : null}
      {isAuthenticated ? <BadgeNavLink to="/shared" label={t('navSharedWithMe')} count={sCount} ariaLabel={sCount > 0 ? t('navSharedUnreadBadge').replace('{count}', String(sCount)) : t('navSharedWithMe')} /> : null}
    </div>
  );
}

export function Header() {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const headerRef = useRef<HTMLElement>(null);
  useHeaderHeightVar(headerRef);
  return (
    <header ref={headerRef} className="z-20 border-b border-ds-accent/25 bg-ds-void/85 backdrop-blur-lg md:sticky md:top-0">
      <nav aria-label="Main navigation" className="mx-auto max-w-6xl space-y-2 px-4 py-3">
        <div data-testid="header-primary-row" className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="inline-flex items-center gap-2.5 rounded font-display text-lg font-bold tracking-wider text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ds-accent/50 bg-ds-accent/15 text-ds-accent shadow-neon">
              <Tv className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{t('appName')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <PrimaryLinks isAuthenticated={isAuthenticated} />
            {!isAuthenticated ? <AccountMenu /> : null}
            <LanguageSwitcher />
          </div>
        </div>
        {isAuthenticated ? (
          <div data-testid="header-account-row" className="flex flex-wrap items-center justify-end border-t border-ds-border/50 pt-2">
            <AccountMenu />
          </div>
        ) : null}
      </nav>
    </header>
  );
}
