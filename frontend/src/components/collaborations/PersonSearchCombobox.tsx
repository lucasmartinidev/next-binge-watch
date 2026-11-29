import { Search } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { usePersonSuggestions } from '@/hooks/usePersonSuggestions';
import type { CollaborationPersonSuggestion, CollaborationPersonSummary } from '@/types/collaboration';
import { SuggestionDropdown } from './SuggestionDropdown';

export type PersonSearchComboboxProps = {
  selectedIds: number[];
  isAtLimit: boolean;
  onSelectPerson: (person: CollaborationPersonSummary) => void;
};

function getNextIndex(key: string, current: number, length: number): number {
  if (length === 0) return -1;
  if (key === 'ArrowDown') return current < length - 1 ? current + 1 : 0;
  return current > 0 ? current - 1 : length - 1;
}

function useComboboxControl(props: PersonSearchComboboxProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { suggestions, loading, error } = usePersonSuggestions({ query, disabled: props.isAtLimit });
  const selectedSet = new Set(props.selectedIds);
  const showDropdown = isOpen && !props.isAtLimit && query.trim().length > 0;
  const handleSelect = (p: CollaborationPersonSuggestion) => {
    props.onSelectPerson({ id: p.id, name: p.name, imageUrl: p.imageUrl, country: p.country, tvmazeUrl: p.tvmazeUrl });
    setQuery(''); setIsOpen(false); setActiveIndex(-1);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') { setIsOpen(false); setActiveIndex(-1); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); setIsOpen(true); setActiveIndex((prev) => getNextIndex(event.key, prev, suggestions.length)); return;
    }
    if (event.key === 'Enter' && showDropdown && activeIndex >= 0) {
      const candidate = suggestions[activeIndex];
      if (candidate && !selectedSet.has(candidate.id)) { event.preventDefault(); handleSelect(candidate); }
    }
  };
  return { query, setQuery, setIsOpen, activeIndex, setActiveIndex, suggestions, loading, error, selectedSet, showDropdown, handleSelect, handleKeyDown };
}

export function PersonSearchCombobox(props: PersonSearchComboboxProps) {
  const { t } = useI18n();
  const inputId = useId();
  const listboxId = useId();
  const ctrl = useComboboxControl(props);
  const activeOption = ctrl.showDropdown && ctrl.activeIndex >= 0 ? ctrl.suggestions[ctrl.activeIndex] : undefined;
  const activeOptionId = activeOption ? `${listboxId}-opt-${activeOption.id}` : undefined;
  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-sm font-semibold text-ds-text">{t('collaborationsSearchLabel')}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ds-muted" aria-hidden="true" />
        <input
          id={inputId} type="text" role="combobox" aria-autocomplete="list" aria-expanded={ctrl.showDropdown}
          aria-controls={listboxId} aria-activedescendant={activeOptionId} disabled={props.isAtLimit}
          value={ctrl.query} placeholder={t('collaborationsSearchPlaceholder')}
          onChange={(e) => { ctrl.setQuery(e.target.value); ctrl.setIsOpen(true); ctrl.setActiveIndex(-1); }}
          onFocus={() => ctrl.setIsOpen(true)} onBlur={() => ctrl.setIsOpen(false)} onKeyDown={ctrl.handleKeyDown}
          className="min-h-[44px] w-full rounded-control border border-ds-border bg-ds-void/70 py-2 pl-10 pr-4 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent disabled:cursor-not-allowed disabled:opacity-50"
        />
        {ctrl.showDropdown ? <SuggestionDropdown listboxId={listboxId} suggestions={ctrl.suggestions} selectedSet={ctrl.selectedSet} activeIndex={ctrl.activeIndex} loading={ctrl.loading} error={ctrl.error} onSelect={ctrl.handleSelect} /> : null}
      </div>
      {props.isAtLimit ? <p role="status" className="text-xs font-medium text-amber-300">{t('collaborationsMaxNotice')}</p> : null}
    </div>
  );
}
