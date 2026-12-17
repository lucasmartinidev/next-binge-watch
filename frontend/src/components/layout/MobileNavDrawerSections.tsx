import { Bookmark, CreditCard, KeyRound, LogIn, LogOut, MonitorPlay, Share2, Shield, Sparkles, UserCircle2, Users } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import type { AuthUser } from '@/types/auth';
import { LanguageSwitcher } from './LanguageSwitcher';

const DRAWER_LINK_CLASS = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-[44px] items-center justify-between gap-2 rounded-control px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${
    isActive ? 'bg-ds-accent text-ds-ink shadow-neon' : 'text-ds-text hover:bg-ds-elevated'
  }`;

function DrawerBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-ds-accent-2 px-1.5 py-0.5 text-[11px] font-bold leading-none text-ds-text">{count}</span>;
}

function NavigationGroup({ friendCount, shareCount, onClose }: { friendCount: number; shareCount: number; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="space-y-1">
      <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ds-muted">{t('navSectionNavigation')}</p>
      <NavLink to="/watchlist" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><Bookmark className="h-4 w-4" aria-hidden="true" /><span>{t('navWatchlist')}</span></span></NavLink>
      <NavLink to="/collaborations" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><Sparkles className="h-4 w-4" aria-hidden="true" /><span>{t('navCollaborations')}</span></span></NavLink>
      <NavLink to="/friends" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><Users className="h-4 w-4" aria-hidden="true" /><span>{t('navFriends')}</span></span><DrawerBadge count={friendCount} /></NavLink>
      <NavLink to="/shared" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><Share2 className="h-4 w-4" aria-hidden="true" /><span>{t('navSharedWithMe')}</span></span><DrawerBadge count={shareCount} /></NavLink>
    </div>
  );
}

function AccountGroup({ user, onClose }: { user: AuthUser; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="space-y-1 border-t border-ds-border/70 pt-3">
      <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ds-muted">{t('navSectionAccount')}</p>
      <NavLink to={`/u/${encodeURIComponent(user.username)}`} onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><UserCircle2 className="h-4 w-4" aria-hidden="true" /><span>{t('navMyProfile')}</span></span></NavLink>
      <NavLink to="/subscriptions" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><CreditCard className="h-4 w-4" aria-hidden="true" /><span>{t('navSubscriptions')}</span></span></NavLink>
      <NavLink to="/account/password" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><KeyRound className="h-4 w-4" aria-hidden="true" /><span>{t('navChangePassword')}</span></span></NavLink>
    </div>
  );
}

function AdminGroup({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="space-y-1 border-t border-ds-border/70 pt-3">
      <p className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ds-muted"><Shield className="h-3 w-3 text-ds-accent" aria-hidden="true" /><span>{t('navSectionAdmin')}</span></p>
      <NavLink to="/admin/users" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><Users className="h-4 w-4" aria-hidden="true" /><span>{t('navUsers')}</span></span></NavLink>
      <NavLink to="/admin/streaming-services" onClick={onClose} className={DRAWER_LINK_CLASS}><span className="inline-flex items-center gap-2.5"><MonitorPlay className="h-4 w-4" aria-hidden="true" /><span>{t('navStreamingServices')}</span></span></NavLink>
    </div>
  );
}

export function MobileNavDrawerSections({ user, friendCount, shareCount, onClose, onLogout }: { user: AuthUser | null; friendCount: number; shareCount: number; onClose: () => void; onLogout: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-1 flex-col justify-between gap-5 overflow-y-auto px-3 py-4">
      <div className="space-y-4">
        {user ? <NavigationGroup friendCount={friendCount} shareCount={shareCount} onClose={onClose} /> : null}
        {user ? <AccountGroup user={user} onClose={onClose} /> : null}
        {user?.role === 'ADMIN' ? <AdminGroup onClose={onClose} /> : null}
        <div className="flex items-center justify-between gap-2 border-t border-ds-border/70 px-3 pt-4">
          <span className="text-xs font-semibold text-ds-muted">{t('languageLabel')}</span>
          <LanguageSwitcher />
        </div>
      </div>
      <div className="border-t border-ds-border/70 pt-3">
        {user ? (
          <button type="button" onClick={onLogout} className="flex min-h-[44px] w-full items-center gap-2.5 rounded-control px-3 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/15">
            <LogOut className="h-4 w-4" aria-hidden="true" /><span>{t('navSignOut')}</span>
          </button>
        ) : (
          <Link to="/login" onClick={onClose} className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-control border border-ds-accent/50 bg-ds-accent/15 px-3 py-2 text-sm font-semibold text-ds-accent hover:bg-ds-accent/25">
            <LogIn className="h-4 w-4" aria-hidden="true" /><span>{t('navSignIn')}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
