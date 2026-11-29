import { Search, Trash2, X } from 'lucide-react';
import { MediaImage } from '@/components/common/MediaImage';
import { NeonButton } from '@/components/ds/NeonButton';
import { useI18n } from '@/hooks/useI18n';
import type { CollaborationPersonSummary } from '@/types/collaboration';

export type SelectedPeopleTrayProps = {
  selectedPeople: CollaborationPersonSummary[];
  canSearch: boolean;
  loading: boolean;
  onRemove: (personId: number) => void;
  onClearAll: () => void;
  onSearch: () => void;
};

function SelectedPersonChip({ person, onRemove }: { person: CollaborationPersonSummary; onRemove: (id: number) => void }) {
  const { t } = useI18n();
  const removeLabel = t('collaborationsRemovePerson').replace('{name}', person.name);
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-ds-accent/45 bg-ds-elevated py-1 pl-1.5 pr-2.5 text-sm text-ds-text">
      <MediaImage src={person.imageUrl} alt={person.name} variant="person" className="h-7 w-7 rounded-full object-cover" />
      <span className="max-w-[160px] truncate font-medium">{person.name}</span>
      <button type="button" aria-label={removeLabel} onClick={() => onRemove(person.id)} className="inline-flex h-6 w-6 items-center justify-center rounded-full text-ds-muted transition hover:bg-white/10 hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function TrayHeader({ count, onClearAll }: { count: number; onClearAll: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold text-ds-text">{t('collaborationsSelectedHeading')}</h2>
        <span className="rounded-full border border-ds-accent/40 bg-ds-accent/10 px-2.5 py-0.5 text-xs font-semibold text-ds-accent">
          {t('collaborationsSelectedCount').replace('{count}', String(count))}
        </span>
      </div>
      {count > 0 ? (
        <button type="button" onClick={onClearAll} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('collaborationsClearAll')}</span>
        </button>
      ) : null}
    </div>
  );
}

export function SelectedPeopleTray({ selectedPeople, canSearch, loading, onRemove, onClearAll, onSearch }: SelectedPeopleTrayProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-3 border-t border-ds-border/60 pt-4">
      <TrayHeader count={selectedPeople.length} onClearAll={onClearAll} />
      {selectedPeople.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selectedPeople.map((person) => <SelectedPersonChip key={person.id} person={person} onRemove={onRemove} />)}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ds-muted">{selectedPeople.length < 2 ? t('collaborationsMinHint') : ''}</p>
        <NeonButton type="button" disabled={!canSearch} onClick={onSearch}>
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>{loading ? t('collaborationsSearchingButton') : t('collaborationsSearchButton')}</span>
        </NeonButton>
      </div>
    </div>
  );
}
