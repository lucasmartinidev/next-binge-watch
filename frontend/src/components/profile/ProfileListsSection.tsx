import { Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HudPanel } from '@/components/ds/HudPanel';
import { ListIcon } from '@/components/lists/ListIcon';
import { ListVisibilityBadge } from '@/components/lists/ListVisibilityBadge';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { ProfileVisibleListItem } from '@/types/sharedList';

type CardProps = { username: string; isOwner: boolean; item: ProfileVisibleListItem; onShare?: (list: ProfileVisibleListItem) => void };

function ProfileListCard({ username, isOwner, item, onShare }: CardProps) {
  const { t } = useI18n();
  const style = LIST_COLOR_STYLES[item.color];
  return (
    <HudPanel as="article" className={`flex flex-col justify-between gap-3 border p-4 ${style.border}`}>
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/u/${encodeURIComponent(username)}/lists/${encodeURIComponent(item.id)}`} className="inline-flex min-w-0 items-center gap-2 font-display text-base font-bold text-ds-text hover:text-ds-accent">
            <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${style.pill}`}><ListIcon icon={item.icon} className="h-4 w-4" /></span>
            <span className="truncate">{item.name}</span>
          </Link>
          {isOwner && item.visibility ? <ListVisibilityBadge visibility={item.visibility} sharedWithCount={item.sharedWithCount} /> : null}
        </div>
        {item.description ? <p className="line-clamp-2 text-xs text-ds-muted">{item.description}</p> : null}
      </div>
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="font-mono text-xs text-ds-muted">{t('listsItemsCount').replace('{count}', String(item.itemCount))}</span>
        <div className="flex items-center gap-2">
          {isOwner && onShare ? <button type="button" onClick={() => onShare(item)} className="inline-flex items-center gap-1 rounded-control border border-ds-accent/40 px-2.5 py-1 text-xs font-semibold text-ds-accent hover:bg-ds-accent/10"><Share2 className="h-3 w-3" aria-hidden="true" /><span>{t('listShareButton')}</span></button> : null}
          <Link to={`/u/${encodeURIComponent(username)}/lists/${encodeURIComponent(item.id)}`} className="rounded-control border border-ds-border px-2.5 py-1 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{t('profileListsViewList')}</Link>
        </div>
      </div>
    </HudPanel>
  );
}

export type ProfileListsSectionProps = {
  username: string;
  isOwner: boolean;
  lists: ProfileVisibleListItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onShareList?: (list: ProfileVisibleListItem) => void;
};

export function ProfileListsSection({ username, isOwner, lists, loading, error, onRetry, onShareList }: ProfileListsSectionProps) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="profile-lists-heading" className="space-y-3">
      <h2 id="profile-lists-heading" className="font-display text-lg font-bold text-ds-text">{t('profileListsHeading')}</h2>
      {loading ? <p role="status" className="text-sm text-ds-muted">{t('loading')}</p> : null}
      {!loading && error ? <div className="flex items-center gap-3 text-sm text-rose-300"><span>{error}</span><button type="button" onClick={onRetry} className="underline">{t('retry')}</button></div> : null}
      {!loading && !error && lists.length === 0 ? <p className="rounded-card border border-ds-border bg-ds-surface p-4 text-sm text-ds-muted">{t('profileListsEmpty')}</p> : null}
      {!loading && !error && lists.length > 0 ? <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">{lists.map((item) => <ProfileListCard key={item.id} username={username} isOwner={isOwner} item={item} onShare={onShareList} />)}</div> : null}
    </section>
  );
}
