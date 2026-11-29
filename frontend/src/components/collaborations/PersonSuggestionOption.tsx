import { Check } from 'lucide-react';
import { MediaImage } from '@/components/common/MediaImage';
import { ListIcon } from '@/components/lists/ListIcon';
import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { CollaborationPersonSuggestion } from '@/types/collaboration';
import type { ListBadgeSummary } from '@/types/list';

export type PersonSuggestionOptionProps = {
  id: string;
  person: CollaborationPersonSuggestion;
  isActive: boolean;
  isSelected: boolean;
  onSelect: (person: CollaborationPersonSuggestion) => void;
};

function PersonListTags({ lists }: { lists: ListBadgeSummary[] }) {
  if (lists.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {lists.map((badge) => (
        <span key={badge.id} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${LIST_COLOR_STYLES[badge.color].pill}`}>
          <ListIcon icon={badge.icon} className="h-3 w-3 shrink-0" />
          <span>{badge.name}</span>
        </span>
      ))}
    </div>
  );
}

function SelectedIndicator({ isSelected }: { isSelected: boolean }) {
  const { t } = useI18n();
  if (!isSelected) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ds-accent/40 bg-ds-accent/10 px-2 py-0.5 text-[11px] font-medium text-ds-accent">
      <Check className="h-3 w-3" aria-hidden="true" />
      {t('collaborationsAlreadySelected')}
    </span>
  );
}

export function PersonSuggestionOption({ id, person, isActive, isSelected, onSelect }: PersonSuggestionOptionProps) {
  const { t } = useI18n();
  const rowStateClass = isSelected ? 'cursor-not-allowed opacity-60' : isActive ? 'cursor-pointer bg-ds-accent/15' : 'cursor-pointer hover:bg-white/5';
  return (
    <li
      id={id} role="option" aria-selected={isActive} aria-disabled={isSelected}
      onMouseDown={(event) => { event.preventDefault(); if (!isSelected) onSelect(person); }}
      className={`flex items-start gap-3 rounded-lg px-3 py-2 transition ${rowStateClass}`}
    >
      <MediaImage src={person.imageUrl} alt={person.name} variant="person" className="h-12 w-10 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-ds-text">{person.name}</span>
          <SelectedIndicator isSelected={isSelected} />
        </div>
        <p className="text-xs text-ds-muted">{person.country ?? t('unknownValue')}</p>
        <PersonListTags lists={person.lists} />
      </div>
    </li>
  );
}
