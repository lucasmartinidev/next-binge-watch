import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HudPanel } from '@/components/ds/HudPanel';
import { ListIcon } from '@/components/lists/ListIcon';
import { ProfileAvatar } from '@/components/profile/ProfileAvatar';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { SharedWithMeListItem } from '@/types/sharedList';

function SharedListCard({ item, leaving, onRequestLeave }: { item: SharedWithMeListItem; leaving: boolean; onRequestLeave: (item: SharedWithMeListItem) => void }) {
  const { t } = useI18n();
  const style = LIST_COLOR_STYLES[item.color];
  const detailUrl = `/u/${encodeURIComponent(item.owner.username)}/lists/${encodeURIComponent(item.listId)}`;
  return (
    <HudPanel as="article" className={`flex flex-col justify-between gap-3 border p-4 ${style.border}`}>
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <Link to={detailUrl} className="inline-flex min-w-0 items-center gap-2 font-display text-base font-bold text-ds-text hover:text-ds-accent">
            <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${style.pill}`}><ListIcon icon={item.icon} className="h-4 w-4" /></span>
            <span className="truncate">{item.name}</span>
          </Link>
          <span className="shrink-0 font-mono text-xs text-ds-muted">{t('listsItemsCount').replace('{count}', String(item.itemCount))}</span>
        </div>
        {item.description ? <p className="line-clamp-2 text-xs text-ds-muted">{item.description}</p> : null}
        <Link to={`/u/${encodeURIComponent(item.owner.username)}`} className="inline-flex items-center gap-2 text-xs text-ds-muted hover:text-ds-accent">
          <ProfileAvatar displayName={item.owner.displayName} username={item.owner.username} avatarColor={item.owner.avatarColor} size="sm" />
          <span>{t('sharedHubSharedBy').replace('{username}', item.owner.username)}</span>
        </Link>
      </div>
      <div className="flex items-center justify-between gap-2 pt-1">
        <Link to={detailUrl} className="rounded-control border border-ds-border px-2.5 py-1 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{t('profileListsViewList')}</Link>
        <button type="button" disabled={leaving} onClick={() => onRequestLeave(item)} className="inline-flex items-center gap-1 rounded-control border border-rose-500/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 disabled:opacity-50">
          <LogOut className="h-3 w-3" aria-hidden="true" />
          <span>{t('sharedHubLeaveButton')}</span>
        </button>
      </div>
    </HudPanel>
  );
}

export function SharedListsPanel({ lists, leavingId, onRequestLeave }: { lists: SharedWithMeListItem[]; leavingId: string | null; onRequestLeave: (item: SharedWithMeListItem) => void }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const owners = Array.from(new Map(lists.map((l) => [l.owner.userId, l.owner])).values());
  const needle = query.trim().toLowerCase();
  const filtered = lists.filter((item) => (ownerFilter === 'all' || item.owner.userId === ownerFilter) && (!needle || item.name.toLowerCase().includes(needle) || item.owner.username.toLowerCase().includes(needle)));
  if (lists.length === 0) {
    return <p className="rounded-card border border-ds-border bg-ds-surface p-6 text-center text-sm text-ds-muted">{t('sharedHubEmptyLists')}</p>;
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('sharedHubSearchPlaceholder')} aria-label={t('sharedHubSearchPlaceholder')} className="min-w-[220px] flex-1 rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
        {owners.length > 1 ? (
          <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} aria-label={t('navFriends')} className="rounded-control border border-ds-border bg-ds-surface px-3 py-2 text-sm text-ds-text">
            <option value="all">{t('scopeAll')}</option>
            {owners.map((o) => <option key={o.userId} value={o.userId}>@{o.username}</option>)}
          </select>
        ) : null}
      </div>
      {filtered.length === 0 ? (
        <p role="status" className="rounded-card border border-ds-border bg-ds-surface p-6 text-center text-sm text-ds-muted">{t('sharedHubNoMatches')}</p>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => <SharedListCard key={item.listId} item={item} leaving={leavingId === item.listId} onRequestLeave={onRequestLeave} />)}
        </div>
      )}
    </div>
  );
}
