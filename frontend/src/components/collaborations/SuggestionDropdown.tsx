import { useI18n } from '@/hooks/useI18n';
import type { CollaborationPersonSuggestion } from '@/types/collaboration';
import { PersonSuggestionOption } from './PersonSuggestionOption';

export type SuggestionDropdownProps = {
  listboxId: string;
  suggestions: CollaborationPersonSuggestion[];
  selectedSet: Set<number>;
  activeIndex: number;
  loading: boolean;
  error: string | null;
  onSelect: (person: CollaborationPersonSuggestion) => void;
};

export function SuggestionDropdown({
  listboxId, suggestions, selectedSet, activeIndex, loading, error, onSelect,
}: SuggestionDropdownProps) {
  const { t } = useI18n();
  return (
    <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-xl border border-ds-accent/45 bg-slate-950 p-2 shadow-2xl">
      {loading ? <p className="px-3 py-2 text-xs text-ds-muted">{t('collaborationsSuggestLoading')}</p> : null}
      {!loading && error ? <p role="alert" className="px-3 py-2 text-xs text-ds-danger">{error}</p> : null}
      {!loading && !error && suggestions.length === 0 ? <p className="px-3 py-2 text-xs text-ds-muted">{t('collaborationsSuggestEmpty')}</p> : null}
      {!loading && !error && suggestions.length > 0 ? (
        <ul id={listboxId} role="listbox" aria-label={t('collaborationsSearchLabel')} className="space-y-1">
          {suggestions.map((person, index) => (
            <PersonSuggestionOption key={person.id} id={`${listboxId}-opt-${person.id}`} person={person} isActive={index === activeIndex} isSelected={selectedSet.has(person.id)} onSelect={onSelect} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
