import { Check, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaImage } from '@/components/common/MediaImage';
import { HudPanel } from '@/components/ds/HudPanel';
import { NeonButton } from '@/components/ds/NeonButton';
import { useI18n } from '@/hooks/useI18n';
import type { PersonListItem } from '@/types/list';
import { ListMembershipBadges } from './ListMembershipBadges';

export type PersonListCardProps = {
  item: PersonListItem;
  onRemove: (personId: number) => void;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggleSelect?: () => void;
};

function SelectablePersonListCard({ item, isSelected, onToggleSelect }: { item: PersonListItem; isSelected: boolean; onToggleSelect?: () => void }) {
  const { t } = useI18n();
  const stateClass = isSelected ? 'border-ds-accent bg-ds-accent/15 shadow-neon' : 'hover:-translate-y-0.5 hover:border-ds-accent/70 hover:shadow-neon';
  return (
    <button type="button" data-genre-theme="person" aria-pressed={isSelected} aria-label={t('collaborationsCardSelectLabel').replace('{name}', item.name)} onClick={onToggleSelect} className={`ds-hud-panel rounded-hud flex w-full flex-col gap-4 p-4 text-left backdrop-blur-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent sm:flex-row sm:items-center ${stateClass}`}>
      <MediaImage src={item.imageUrl} alt={item.name} variant="person" className="h-24 w-18 shrink-0 self-center border-ds-accent/40 sm:self-start" />
      <div className="flex flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-display text-lg font-bold text-ds-text">{item.name}</p>
            {item.country ? <p className="text-xs text-ds-muted">{item.country}</p> : null}
          </div>
          {isSelected ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ds-accent/60 bg-ds-accent/20 px-2.5 py-0.5 text-xs font-semibold text-ds-accent">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('collaborationsCardSelectedBadge')}</span>
            </span>
          ) : null}
        </div>
        <ListMembershipBadges lists={item.lists} />
      </div>
    </button>
  );
}

export function PersonListCard({ item, onRemove, isSelecting = false, isSelected = false, onToggleSelect }: PersonListCardProps) {
  const { t } = useI18n();
  if (isSelecting) {
    return <SelectablePersonListCard item={item} isSelected={isSelected} onToggleSelect={onToggleSelect} />;
  }
  return (
    <HudPanel as="article" genreTheme="person" className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <Link to={`/people/${item.personId}`} aria-label={item.name} className="shrink-0 self-center rounded sm:self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <MediaImage src={item.imageUrl} alt={item.name} variant="person" className="h-24 w-18 border-ds-accent/40" />
      </Link>
      <div className="flex flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link to={`/people/${item.personId}`} className="font-display text-lg font-bold text-ds-text hover:text-ds-accent">{item.name}</Link>
            {item.country ? <p className="text-xs text-ds-muted">{item.country}</p> : null}
          </div>
          <NeonButton variant="danger" onClick={() => onRemove(item.personId)} ariaLabel={`${t('listDetailRemoveItem')} ${item.name}`} className="min-h-[36px] px-3 py-1 text-xs">
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('listDetailRemoveItem')}</span>
          </NeonButton>
        </div>
        <ListMembershipBadges lists={item.lists} />
      </div>
    </HudPanel>
  );
}
