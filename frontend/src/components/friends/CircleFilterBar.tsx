import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { FriendCircleSummary } from '@/types/friendCircle';

export type CircleFilterValue = 'all' | 'uncategorized' | string;

type Props = {
  circles: FriendCircleSummary[];
  selected: CircleFilterValue;
  onSelect: (value: CircleFilterValue) => void;
};

export function CircleFilterBar({ circles, selected, onSelect }: Props) {
  const { t } = useI18n();
  if (circles.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('circlesPickerFilterLabel')}>
      <button type="button" aria-pressed={selected === 'all'} onClick={() => onSelect('all')} className={`rounded-full border px-3 py-1 text-xs font-semibold ${selected === 'all' ? 'border-ds-accent bg-ds-accent text-ds-ink' : 'border-ds-border text-ds-muted hover:text-ds-text'}`}>
        {t('circlesFilterAll')}
      </button>
      {circles.map((c) => (
        <button key={c.id} type="button" aria-pressed={selected === c.id} onClick={() => onSelect(c.id)} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${selected === c.id ? LIST_COLOR_STYLES[c.color].pill : 'border-ds-border text-ds-muted hover:text-ds-text'}`}>
          <span className={`h-2 w-2 rounded-full ${LIST_COLOR_STYLES[c.color].swatch}`} aria-hidden="true" />
          <span>{c.name} ({c.memberCount})</span>
        </button>
      ))}
      <button type="button" aria-pressed={selected === 'uncategorized'} onClick={() => onSelect('uncategorized')} className={`rounded-full border px-3 py-1 text-xs font-semibold ${selected === 'uncategorized' ? 'border-ds-accent bg-ds-accent text-ds-ink' : 'border-ds-border text-ds-muted hover:text-ds-text'}`}>
        {t('circlesFilterUncategorized')}
      </button>
    </div>
  );
}
