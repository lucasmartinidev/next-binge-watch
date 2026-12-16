import { Globe, Lock, UserCheck, Users } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import type { ListVisibility } from '@/types/list';

const VISIBILITY_META: Record<ListVisibility, { key: 'listVisibilityPrivate' | 'listVisibilitySelected' | 'listVisibilityFriends' | 'listVisibilityPublic'; style: string }> = {
  private: { key: 'listVisibilityPrivate', style: 'border-white/15 bg-white/5 text-[var(--ds-muted)]' },
  selected: { key: 'listVisibilitySelected', style: 'border-amber-400/40 bg-amber-500/10 text-amber-200' },
  friends: { key: 'listVisibilityFriends', style: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200' },
  public: { key: 'listVisibilityPublic', style: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200' },
};

function VisibilityIcon({ visibility }: { visibility: ListVisibility }) {
  if (visibility === 'public') return <Globe className="h-3 w-3" aria-hidden="true" />;
  if (visibility === 'friends') return <Users className="h-3 w-3" aria-hidden="true" />;
  if (visibility === 'selected') return <UserCheck className="h-3 w-3" aria-hidden="true" />;
  return <Lock className="h-3 w-3" aria-hidden="true" />;
}

export function ListVisibilityBadge({ visibility = 'private', sharedWithCount = 0 }: { visibility?: ListVisibility; sharedWithCount?: number }) {
  const { t } = useI18n();
  const meta = VISIBILITY_META[visibility];
  const label = visibility === 'selected' && sharedWithCount > 0 ? `${t(meta.key)} (${sharedWithCount})` : t(meta.key);
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.style}`}>
      <VisibilityIcon visibility={visibility} />
      <span>{label}</span>
    </span>
  );
}
