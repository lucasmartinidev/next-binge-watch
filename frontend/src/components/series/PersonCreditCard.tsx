import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaImage } from '@/components/common/MediaImage';
import { useI18n } from '@/hooks/useI18n';
import type { ListBadgeSummary } from '@/types/list';
import { PersonListSummaryPill } from './PersonListSummaryPill';

type PersonCreditCardProps = {
  personId: number;
  name: string;
  imageUrl: string | null;
  roleLabel: string;
  lists?: ListBadgeSummary[];
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggle?: () => void;
};

function CreditCardContent({ name, imageUrl, roleLabel, lists, isSelected }: { name: string; imageUrl: string | null; roleLabel: string; lists?: ListBadgeSummary[]; isSelected?: boolean }) {
  const { t } = useI18n();
  return (
    <>
      <MediaImage src={imageUrl} alt={name} variant="person" className="h-14 w-11 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-sm font-semibold text-ds-text group-hover:text-ds-accent">{name}</p>
        <p className="truncate text-xs text-ds-muted">{roleLabel}</p>
        <PersonListSummaryPill lists={lists} />
      </div>
      {isSelected ? (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ds-accent/60 bg-ds-accent/20 px-2 py-0.5 text-[11px] font-semibold text-ds-accent">
          <Check className="h-3 w-3" aria-hidden="true" />
          <span>{t('collaborationsCardSelectedBadge')}</span>
        </span>
      ) : null}
    </>
  );
}

export function PersonCreditCard({ personId, name, imageUrl, roleLabel, lists, isSelecting = false, isSelected = false, onToggle }: PersonCreditCardProps) {
  const { t } = useI18n();
  const baseClass = 'ds-hud-panel group flex w-full items-center gap-3 rounded-xl p-2.5 text-left backdrop-blur-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent';
  if (isSelecting) {
    const selectedClass = isSelected ? 'border-ds-accent bg-ds-accent/15 shadow-neon' : 'hover:-translate-y-0.5 hover:border-ds-accent/70 hover:shadow-neon';
    return (
      <button type="button" aria-pressed={isSelected} aria-label={t('collaborationsCardSelectLabel').replace('{name}', name)} onClick={onToggle} className={`${baseClass} ${selectedClass}`}>
        <CreditCardContent name={name} imageUrl={imageUrl} roleLabel={roleLabel} lists={lists} isSelected={isSelected} />
      </button>
    );
  }
  return (
    <Link to={`/people/${personId}`} className={`${baseClass} hover:-translate-y-0.5 hover:border-ds-accent/70 hover:shadow-neon`}>
      <CreditCardContent name={name} imageUrl={imageUrl} roleLabel={roleLabel} lists={lists} />
    </Link>
  );
}
