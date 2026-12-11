import { User } from 'lucide-react';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { ProfileAvatarColor } from '@/types/userProfile';
import { getProfileInitials } from './userProfileUtils';

type ProfileAvatarProps = {
  displayName: string | null;
  username: string;
  avatarColor: ProfileAvatarColor | null;
};

export function ProfileAvatar({ displayName, username, avatarColor }: ProfileAvatarProps) {
  if (avatarColor === null) {
    return (
      <div
        aria-hidden="true"
        data-testid="profile-avatar-neutral"
        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-ds-border bg-ds-elevated text-ds-muted"
      >
        <User className="h-9 w-9" />
      </div>
    );
  }
  const palette = LIST_COLOR_STYLES[avatarColor];
  const initials = getProfileInitials(displayName, username);
  return (
    <div
      aria-hidden="true"
      data-testid="profile-avatar-colored"
      className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 font-display text-2xl font-bold ${palette.pill}`}
    >
      {initials}
    </div>
  );
}
