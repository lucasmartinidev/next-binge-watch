import { ArrowLeft, Eye } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingState } from '@/components/common/LoadingState';
import { ListIcon } from '@/components/lists/ListIcon';
import { SharedPersonCard } from '@/components/shared/SharedPersonCard';
import { SharedSeriesCard } from '@/components/shared/SharedSeriesCard';
import { usePageGenreTheme } from '@/hooks/useGenreTheme';
import { useI18n } from '@/hooks/useI18n';
import { useSharedListDetail } from '@/hooks/useSharedListDetail';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { SharedListDetailResponse, SharedPersonListItem, SharedSeriesListItem } from '@/types/sharedList';

function SharedDetailHeader({ detail }: { detail: SharedListDetailResponse }) {
  const { t } = useI18n();
  const { list, owner, isOwner } = detail;
  const style = LIST_COLOR_STYLES[list.color];
  return (
    <header className={`space-y-3 rounded-2xl border bg-[var(--ds-surface)] p-5 ${style.border}`}>
      <Link to={`/u/${encodeURIComponent(owner.username)}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ds-accent hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t('sharedDetailOwnerBy').replace('{username}', owner.username)}</span>
      </Link>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${style.pill}`}><ListIcon icon={list.icon} className="h-5 w-5" /></span>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{list.name}</h1>
        {!isOwner ? <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-[var(--ds-muted)]"><Eye className="h-3 w-3" aria-hidden="true" /><span>{t('sharedDetailReadOnlyBadge')}</span></span> : null}
      </div>
      {list.description ? <p className="text-sm text-[var(--ds-muted)]">{list.description}</p> : null}
    </header>
  );
}

export function SharedListDetailView() {
  const { username, listId } = useParams();
  const { t } = useI18n();
  const { detail, loading, notFound, error, addingSeriesId, reload, quickAddSeries } = useSharedListDetail(username, listId);
  usePageGenreTheme('default');
  if (loading) return <LoadingState />;
  if (notFound) return <EmptyState title={t('sharedDetailNotFoundTitle')} description={t('sharedDetailNotFoundBody')} />;
  if (error || !detail) return <ErrorState message={error ?? t('genericError')} onRetry={() => void reload()} />;
  return (
    <div className="space-y-6">
      <SharedDetailHeader detail={detail} />
      {detail.items.length === 0 ? <p className="rounded-card border border-ds-border bg-ds-surface p-6 text-center text-sm text-ds-muted">{t('sharedDetailEmptyItems')}</p> : null}
      {detail.list.entityType === 'series' && detail.items.length > 0 ? (
        <ul className="space-y-3">{(detail.items as SharedSeriesListItem[]).map((item) => <li key={item.seriesId}><SharedSeriesCard item={item} ownerUsername={detail.owner.username} adding={addingSeriesId === item.seriesId} onQuickAdd={(id) => void quickAddSeries(id)} /></li>)}</ul>
      ) : null}
      {detail.list.entityType === 'person' && detail.items.length > 0 ? (
        <ul className="space-y-3">{(detail.items as SharedPersonListItem[]).map((item) => <li key={item.personId}><SharedPersonCard item={item} /></li>)}</ul>
      ) : null}
    </div>
  );
}
