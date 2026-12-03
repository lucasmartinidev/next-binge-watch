import { CheckSquare, Compass, X } from 'lucide-react';
import { useEffect, useId } from 'react';
import { NeonButton } from '@/components/ds/NeonButton';
import type { CollaborationSelectionState } from '@/hooks/useCollaborationSelection';
import { useI18n } from '@/hooks/useI18n';

export type CollaborationSelectionBarProps = {
  selection: CollaborationSelectionState;
  onExplore: () => void;
};

function useEscapeCancel(onCancel: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"]')) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);
}

function IdleSelectionTrigger({ canStart, onStart }: { canStart: boolean; onStart: () => void }) {
  const { t } = useI18n();
  const hintId = useId();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <NeonButton type="button" variant="secondary" disabled={!canStart} ariaDescribedBy={!canStart ? hintId : undefined} onClick={onStart}>
        <CheckSquare className="h-4 w-4" aria-hidden="true" />
        <span>{t('collaborationsSelectStart')}</span>
      </NeonButton>
      {!canStart ? <p id={hintId} className="text-xs text-ds-muted">{t('collaborationsSelectDisabledHint')}</p> : null}
    </div>
  );
}

function ActiveSelectionToolbar({ selection, onExplore }: CollaborationSelectionBarProps) {
  const { t } = useI18n();
  useEscapeCancel(selection.cancelSelection);
  const counterText = t('collaborationsSelectCounter').replace('{count}', String(selection.selectedCount));
  const statusText = selection.limitAttempted ? t('collaborationsSelectMaxWarning') : t('collaborationsSelectModeHint');
  return (
    <div role="region" aria-label={t('collaborationsSelectStart')} className="sticky top-[calc(var(--app-header-height,4.5rem)+0.5rem)] z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ds-accent/50 bg-slate-950/95 p-2.5 shadow-neon backdrop-blur-md sm:gap-3 sm:p-3.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="rounded-full border border-ds-accent/50 bg-ds-accent/15 px-3 py-1 text-xs font-bold text-ds-accent">{counterText}</span>
        <p role={selection.limitAttempted ? 'alert' : undefined} className={selection.limitAttempted ? 'text-xs font-medium text-amber-300' : 'text-xs text-ds-muted'}>{statusText}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <NeonButton type="button" variant="secondary" onClick={selection.cancelSelection}>
          <X className="h-4 w-4" aria-hidden="true" />
          <span>{t('collaborationsSelectCancel')}</span>
        </NeonButton>
        <NeonButton type="button" disabled={!selection.canExplore} onClick={onExplore}>
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>{t('collaborationsExploreCta')}</span>
        </NeonButton>
      </div>
    </div>
  );
}

function formatLiveAnnouncement(selection: CollaborationSelectionState, t: ReturnType<typeof useI18n>['t']): string {
  if (!selection.isSelecting) {
    return selection.wasCancelled ? t('collaborationsSelectCancelledAnnouncement') : '';
  }
  const counterText = t('collaborationsSelectCounter').replace('{count}', String(selection.selectedCount));
  if (selection.limitAttempted) return `${counterText} ${t('collaborationsSelectMaxWarning')}`;
  if (selection.selectedCount === 0) return `${t('collaborationsSelectActiveAnnouncement')} ${counterText}`;
  return counterText;
}

export function CollaborationSelectionBar({ selection, onExplore }: CollaborationSelectionBarProps) {
  const { t } = useI18n();
  const liveMessage = formatLiveAnnouncement(selection, t);
  return (
    <>
      {selection.isSelecting ? <ActiveSelectionToolbar selection={selection} onExplore={onExplore} /> : <IdleSelectionTrigger canStart={selection.canStart} onStart={selection.startSelection} />}
      <div aria-live="polite" className="sr-only">{liveMessage}</div>
    </>
  );
}
