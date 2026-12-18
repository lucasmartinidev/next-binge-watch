import { User } from 'lucide-react';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { ProfileAvatarColor } from '@/types/userProfile';
import { getProfileInitials } from './userProfileUtils';

type ProfileAvatarProps = {
  displayName: string | null;
  username: string;
  avatarColor: ProfileAvatarColor | null;
  size?: 'xs' | 'sm' | 'lg';
};

export function ProfileAvatar({ displayName, username, avatarColor, size = 'lg' }: ProfileAvatarProps) {
  const boxClass = size === 'xs' ? 'h-8 w-8 text-xs' : size === 'sm' ? 'h-11 w-11 text-sm' : 'h-20 w-20 text-2xl';
  const iconClass = size === 'xs' ? 'h-4 w-4' : size === 'sm' ? 'h-5 w-5' : 'h-9 w-9';
  if (avatarColor === null) {
    return (
      <div
        aria-hidden="true"
        data-testid="profile-avatar-neutral"
        className={`flex shrink-0 items-center justify-center rounded-full border border-ds-border bg-ds-elevated text-ds-muted ${boxClass}`}
      >
        <User className={iconClass} />
      </div>
    );
  }
  const palette = LIST_COLOR_STYLES[avatarColor] ?? LIST_COLOR_STYLES.cyan;
  const initials = getProfileInitials(displayName, username);
  return (
    <div
      aria-hidden="true"
      data-testid={size === 'lg' ? 'profile-avatar-colored' : 'profile-avatar-preview'}
      className={`flex shrink-0 items-center justify-center rounded-full border-2 font-display font-bold ${boxClass} ${palette.pill}`}
    >
      {initials}
    </div>
  );
}
