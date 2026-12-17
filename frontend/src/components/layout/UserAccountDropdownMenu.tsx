import { CreditCard, KeyRound, LogOut, MonitorPlay, Shield, UserCircle2, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import type { AuthUser } from '@/types/auth';
import { LanguageSwitcher } from './LanguageSwitcher';

const MENU_ITEM_CLASS = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-[40px] w-full items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${
    isActive ? 'bg-ds-accent/20 text-ds-accent' : 'text-ds-text hover:bg-ds-elevated'
  }`;

function DropdownIdentityHeader({ user }: { user: AuthUser }) {
  return (
    <div className="border-b border-ds-border/70 px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-ds-text">{user.displayName ?? user.username}</p>
        <span className="shrink-0 rounded bg-ds-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ds-accent">{user.role}</span>
      </div>
      <p className="truncate text-xs text-ds-muted">@{user.username}</p>
    </div>
  );
}

function AdminSection({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="border-t border-ds-border/70 py-1.5">
      <p className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ds-muted">
        <Shield className="h-3 w-3 text-ds-accent" aria-hidden="true" />
        <span>{t('navSectionAdmin')}</span>
      </p>
      <NavLink to="/admin/users" role="menuitem" onClick={onClose} className={MENU_ITEM_CLASS}><Users className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t('navUsers')}</span></NavLink>
      <NavLink to="/admin/streaming-services" role="menuitem" onClick={onClose} className={MENU_ITEM_CLASS}><MonitorPlay className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t('navStreamingServices')}</span></NavLink>
    </div>
  );
}

export function UserAccountDropdownMenu({ user, onClose, onLogout }: { user: AuthUser; onClose: () => void; onLogout: () => void }) {
  const { t } = useI18n();
  return (
    <div role="menu" aria-label={t('navSectionAccount')} className="absolute right-0 top-full z-40 mt-2 w-64 rounded-panel border border-ds-border bg-ds-surface/95 p-1.5 shadow-2xl backdrop-blur-xl">
      <DropdownIdentityHeader user={user} />
      <div className="py-1.5">
        <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ds-muted">{t('navSectionAccount')}</p>
        <NavLink to={`/u/${encodeURIComponent(user.username)}`} role="menuitem" onClick={onClose} className={MENU_ITEM_CLASS}><UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t('navMyProfile')}</span></NavLink>
        <NavLink to="/subscriptions" role="menuitem" onClick={onClose} className={MENU_ITEM_CLASS}><CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t('navSubscriptions')}</span></NavLink>
        <NavLink to="/account/password" role="menuitem" onClick={onClose} className={MENU_ITEM_CLASS}><KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{t('navChangePassword')}</span></NavLink>
      </div>
      {user.role === 'ADMIN' ? <AdminSection onClose={onClose} /> : null}
      <div className="flex items-center justify-between gap-2 border-t border-ds-border/70 px-3 py-2">
        <span className="text-xs font-semibold text-ds-muted">{t('languageLabel')}</span>
        <LanguageSwitcher />
      </div>
      <div className="border-t border-ds-border/70 pt-1.5">
        <button type="button" role="menuitem" onClick={onLogout} className="flex min-h-[40px] w-full items-center gap-2.5 rounded-control px-3 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('navSignOut')}</span>
        </button>
      </div>
    </div>
  );
}
