import { CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { useI18n } from '@/hooks/useI18n';
import type { SeriesShareInboxItem } from '@/types/seriesShare';
import { RecommendedSeriesCard } from './RecommendedSeriesCard';

type PanelProps = {
  items: SeriesShareInboxItem[];
  unreadCount: number;
  actingId: string | null;
  onAddWatchlist: (item: SeriesShareInboxItem) => void;
  onMarkRead: (shareId: string) => void;
  onMarkAllRead: () => void;
  onDismiss: (shareId: string) => void;
};

function InboxFilterBar(props: { filterMode: 'all' | 'unread'; senderId: string; query: string; owners: Array<{ userId: string; username: string }>; unreadCount: number; busy: boolean; onMode: (m: 'all' | 'unread') => void; onSender: (id: string) => void; onQuery: (q: string) => void; onMarkAll: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="inline-flex rounded-control border border-ds-border bg-ds-surface p-0.5">
        {(['all', 'unread'] as const).map((mode) => (
          <button key={mode} type="button" aria-pressed={props.filterMode === mode} onClick={() => props.onMode(mode)} className={`rounded-control px-3 py-1 text-xs font-semibold ${props.filterMode === mode ? 'bg-ds-accent text-ds-ink' : 'text-ds-muted hover:text-ds-text'}`}>
            {mode === 'all' ? t('seriesInboxFilterAll') : `${t('seriesInboxFilterUnread')} (${props.unreadCount})`}
          </button>
        ))}
      </div>
      <input type="search" value={props.query} onChange={(e) => props.onQuery(e.target.value)} placeholder={t('seriesInboxSearchPlaceholder')} aria-label={t('seriesInboxSearchPlaceholder')} className="min-w-[200px] flex-1 rounded-control border border-ds-border bg-ds-surface px-3 py-1.5 text-sm text-ds-text focus:border-ds-accent focus:outline-none" />
      {props.owners.length > 1 ? (
        <select value={props.senderId} onChange={(e) => props.onSender(e.target.value)} aria-label={t('navFriends')} className="rounded-control border border-ds-border bg-ds-surface px-3 py-1.5 text-sm text-ds-text">
          <option value="all">{t('scopeAll')}</option>
          {props.owners.map((o) => <option key={o.userId} value={o.userId}>@{o.username}</option>)}
        </select>
      ) : null}
      {props.unreadCount > 0 ? <button type="button" disabled={props.busy} onClick={props.onMarkAll} className="inline-flex items-center gap-1.5 rounded-control border border-ds-accent/40 px-3 py-1.5 text-xs font-semibold text-ds-accent hover:bg-ds-accent/10 disabled:opacity-50"><CheckCheck className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('seriesInboxMarkAllRead')}</span></button> : null}
    </div>
  );
}

export function RecommendedSeriesPanel({ items, unreadCount, actingId, onAddWatchlist, onMarkRead, onMarkAllRead, onDismiss }: PanelProps) {
  const { t } = useI18n();
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [senderId, setSenderId] = useState('all');
  const [query, setQuery] = useState('');
  if (items.length === 0) return <EmptyState title={t('seriesInboxEmptyTitle')} description={t('seriesInboxEmptyBody')} />;
  const owners = Array.from(new Map(items.map((i) => [i.sender.userId, i.sender])).values());
  const needle = query.trim().toLowerCase();
  const filtered = items.filter((item) => (filterMode === 'all' || !item.isRead) && (senderId === 'all' || item.sender.userId === senderId) && (!needle || (item.series.localizedName ?? item.series.name).toLowerCase().includes(needle) || item.sender.username.toLowerCase().includes(needle)));
  return (
    <div className="space-y-4">
      <InboxFilterBar filterMode={filterMode} senderId={senderId} query={query} owners={owners} unreadCount={unreadCount} busy={actingId !== null} onMode={setFilterMode} onSender={setSenderId} onQuery={setQuery} onMarkAll={onMarkAllRead} />
      {filtered.length === 0 ? <p role="status" className="rounded-card border border-ds-border bg-ds-surface p-6 text-center text-sm text-ds-muted">{t('seriesInboxNoMatches')}</p> : (
        <div className="space-y-3">{filtered.map((item) => <RecommendedSeriesCard key={item.id} item={item} busy={actingId === item.id || actingId === 'all'} onAddWatchlist={onAddWatchlist} onMarkRead={onMarkRead} onDismiss={onDismiss} />)}</div>
      )}
    </div>
  );
}
