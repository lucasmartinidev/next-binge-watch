import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import type { BlockedUserItem } from '@/types/friendship';

type Props = {
  blocked: BlockedUserItem[];
  actingId: string | null;
  onUnblock: (userId: string) => Promise<void>;
};

export function BlockedUsersPanel({ blocked, actingId, onUnblock }: Props) {
  const { t, locale } = useI18n();
  if (blocked.length === 0) {
    return <p className="rounded-card border border-ds-border bg-ds-surface p-6 text-center text-sm text-ds-muted">{t('friendsBlockedEmpty')}</p>;
  }
  return (
    <ul className="space-y-3">
      {blocked.map((item) => (
        <li key={item.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-ds-border bg-ds-surface p-4">
          <div>
            <Link to={`/u/${encodeURIComponent(item.username)}`} className="font-semibold text-ds-text hover:text-ds-accent">@{item.username}</Link>
            <p className="text-xs text-ds-muted">{t('friendsBlockedSince').replace('{date}', new Date(item.blockedAt).toLocaleDateString(locale))}</p>
          </div>
          <button type="button" disabled={actingId === item.userId} onClick={() => { void onUnblock(item.userId); }} className="min-h-[40px] rounded-control border border-ds-accent/40 px-3.5 py-1.5 text-xs font-semibold text-ds-accent hover:bg-ds-accent/10 disabled:opacity-50">{t('friendsUnblock')}</button>
        </li>
      ))}
    </ul>
  );
}
