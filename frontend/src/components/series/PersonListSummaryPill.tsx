import { useI18n } from '@/hooks/useI18n';
import { LIST_COLOR_STYLES } from '@/styles/listPalette';
import type { ListBadgeSummary } from '@/types/list';
import { buildPersonListBadgeSummary } from './personListBadgeUtils';

export function PersonListSummaryPill({ lists }: { lists?: ListBadgeSummary[] }) {
  const { t } = useI18n();
  const summary = buildPersonListBadgeSummary(lists ?? []);
  if (!summary) return null;
  const tooltip = t('personListsTooltip').replace('{names}', summary.allNames);
  const colorClass = LIST_COLOR_STYLES[summary.primary.color].pill;
  return (
    <span
      title={tooltip}
      aria-label={tooltip}
      className={`mt-1 inline-flex max-w-full items-center whitespace-nowrap rounded-chip border px-2 py-0.5 text-[11px] font-semibold leading-tight ${colorClass}`}
    >
      {summary.pillText}
    </span>
  );
}
