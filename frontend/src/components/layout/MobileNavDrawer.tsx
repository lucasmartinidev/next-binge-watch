import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useAuth } from '@/hooks/useAuth';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { AuthUser } from '@/types/auth';
import { MobileNavDrawerSections } from './MobileNavDrawerSections';

function DrawerHeader({ user, onClose }: { user: AuthUser | null; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-2 border-b border-ds-border/70 px-4 py-3">
      {user ? (
        <div className="flex min-w-0 items-center gap-2.5">
          <ProfileAvatar displayName={user.displayName ?? null} username={user.username} avatarColor={user.avatarColor ?? 'cyan'} size="xs" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ds-text">{user.displayName ?? user.username}</p>
            <p className="truncate text-xs text-ds-muted">@{user.username} · {user.role}</p>
          </div>
        </div>
      ) : (
        <span className="font-display text-sm font-bold tracking-wider text-ds-text">{t('appName')}</span>
      )}
      <button type="button" onClick={onClose} aria-label={t('navMenuCloseLabel')} className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-control text-ds-muted hover:bg-ds-elevated hover:text-ds-text">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function MobileNavDrawer({ isOpen, friendCount, shareCount, onClose }: { isOpen: boolean; friendCount: number; shareCount: number; onClose: () => void }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  useEscapeKey(isOpen, onClose);
  if (!isOpen) return null;
  const handleLogout = async () => { onClose(); await logout(); navigate('/'); };
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm md:hidden">
      <button type="button" aria-label={t('navMenuCloseLabel')} onClick={onClose} className="flex-1 cursor-default" />
      <div role="dialog" aria-modal="true" aria-label={t('navSectionNavigation')} className="flex h-full w-72 max-w-[85vw] flex-col border-l border-ds-border bg-ds-surface shadow-2xl">
        <DrawerHeader user={user} onClose={onClose} />
        <MobileNavDrawerSections user={user} friendCount={friendCount} shareCount={shareCount} onClose={onClose} onLogout={() => void handleLogout()} />
      </div>
    </div>,
    document.body,
  );
}
