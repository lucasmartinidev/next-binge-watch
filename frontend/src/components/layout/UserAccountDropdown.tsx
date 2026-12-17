import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useAuth } from '@/hooks/useAuth';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { AuthUser } from '@/types/auth';
import { UserAccountDropdownMenu } from './UserAccountDropdownMenu';

function useOutsidePointerClose(ref: RefObject<HTMLDivElement | null>, isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [ref, isOpen, onClose]);
}

export function UserAccountDropdown({ user }: { user: AuthUser }) {
  const { logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const isOpen = openForPath === location.pathname;
  const close = () => setOpenForPath(null);
  useEscapeKey(isOpen, close);
  useOutsidePointerClose(containerRef, isOpen, close);
  const displayLabel = user.displayName ?? user.username;
  const handleLogout = async () => { close(); await logout(); navigate('/'); };
  return (
    <div ref={containerRef} className="relative">
      <button type="button" data-testid="account-menu-trigger" aria-haspopup="menu" aria-expanded={isOpen} aria-label={t('navAccountMenuLabel').replace('{name}', displayLabel)} onClick={() => setOpenForPath(isOpen ? null : location.pathname)} className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-ds-border bg-ds-elevated/80 py-1 pl-1 pr-3 text-sm font-semibold text-ds-text transition hover:border-ds-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <ProfileAvatar displayName={user.displayName ?? null} username={user.username} avatarColor={user.avatarColor ?? 'cyan'} size="xs" />
        <span className="max-w-[130px] truncate">{displayLabel}</span>
        <ChevronDown className={`h-4 w-4 text-ds-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {isOpen ? <UserAccountDropdownMenu user={user} onClose={close} onLogout={() => void handleLogout()} /> : null}
    </div>
  );
}
