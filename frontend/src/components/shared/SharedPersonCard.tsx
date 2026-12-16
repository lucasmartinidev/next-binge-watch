import { Link } from 'react-router-dom';
import { HudPanel } from '@/components/ds/HudPanel';
import { useI18n } from '@/hooks/useI18n';
import type { SharedPersonListItem } from '@/types/sharedList';

export function SharedPersonCard({ item }: { item: SharedPersonListItem }) {
  const { t } = useI18n();
  return (
    <HudPanel as="article" className="flex items-center justify-between gap-3 border border-ds-border p-4">
      <div className="flex min-w-0 items-center gap-3">
        {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-14 w-14 shrink-0 rounded-full object-cover" /> : <div className="h-14 w-14 shrink-0 rounded-full border border-ds-border bg-ds-elevated" />}
        <div className="min-w-0 space-y-1">
          <Link to={`/people/${item.personId}`} className="block truncate font-display text-base font-bold text-ds-text hover:text-ds-accent">{item.name}</Link>
          {item.country ? <p className="text-xs text-ds-muted">{item.country}</p> : null}
        </div>
      </div>
      <Link to={`/people/${item.personId}`} className="shrink-0 rounded-control border border-ds-border px-3 py-1.5 text-xs font-semibold text-ds-text hover:bg-ds-elevated">{t('sharedDetailViewPerson')}</Link>
    </HudPanel>
  );
}
