import { useI18n } from '@/hooks/useI18n';
import type { CollaborationListFilter } from '@/types/collaboration';

export type CollaborationFilterBarProps = {
  activeFilter: CollaborationListFilter;
  counts: { all: number; notInLists: number; inLists: number };
  onChange: (filter: CollaborationListFilter) => void;
};

export function CollaborationFilterBar({ activeFilter, counts, onChange }: CollaborationFilterBarProps) {
  const { t } = useI18n();
  const options: { key: CollaborationListFilter; label: string }[] = [
    { key: 'all', label: t('collaborationsFilterAll').replace('{count}', String(counts.all)) },
    { key: 'not_in_lists', label: t('collaborationsFilterNotInLists').replace('{count}', String(counts.notInLists)) },
    { key: 'in_lists', label: t('collaborationsFilterInLists').replace('{count}', String(counts.inLists)) },
  ];
  return (
    <div role="group" aria-label={t('collaborationsTitle')} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isActive = activeFilter === option.key;
        const style = isActive
          ? 'border-ds-accent bg-ds-accent text-ds-ink shadow-neon'
          : 'border-ds-border bg-ds-elevated text-ds-muted hover:border-ds-accent/60 hover:text-ds-text';
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.key)}
            className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent ${style}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
