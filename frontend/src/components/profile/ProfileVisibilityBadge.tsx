import { Globe, Lock, Users } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import type { ProfileVisibility } from '@/types/userProfile';

type ProfileVisibilityBadgeProps = {
  visibility: ProfileVisibility;
};

export function ProfileVisibilityBadge({ visibility }: ProfileVisibilityBadgeProps) {
  const { t } = useI18n();
  if (visibility === 'public') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
        <Globe className="h-3 w-3" aria-hidden="true" />
        <span>{t('profileVisibilityPublic')}</span>
      </span>
    );
  }
  if (visibility === 'friends') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-200">
        <Users className="h-3 w-3" aria-hidden="true" />
        <span>{t('profileVisibilityFriends')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ds-border bg-ds-elevated px-2 py-0.5 text-[11px] font-semibold text-ds-muted">
      <Lock className="h-3 w-3" aria-hidden="true" />
      <span>{t('profileVisibilityPrivate')}</span>
    </span>
  );
}
