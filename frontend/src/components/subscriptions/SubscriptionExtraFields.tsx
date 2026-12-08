import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';

type SubscriptionExtraFieldsProps = {
  isEditing: boolean;
  notes: string;
  saving: boolean;
  disableCreate: boolean;
  errorId?: string;
  onNotesChange: (value: string) => void;
  onClose: () => void;
};

function getSubmitKey(saving: boolean, isEditing: boolean): TranslationKey {
  if (saving) return 'subscriptionsSaving';
  return isEditing ? 'subscriptionsSaveEdit' : 'subscriptionsSaveCreate';
}

function ModalFooterButtons({ isEditing, saving, disableCreate, onClose }: {
  isEditing: boolean; saving: boolean; disableCreate: boolean; onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex justify-end gap-2 pt-1">
      <button type="button" onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-1.5 text-sm font-semibold text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        {t('subscriptionsCancel')}
      </button>
      <button type="submit" disabled={saving || disableCreate} aria-busy={saving} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-1.5 text-sm font-bold text-ds-ink shadow-neon disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        {t(getSubmitKey(saving, isEditing))}
      </button>
    </div>
  );
}

export function SubscriptionExtraFields({ isEditing, notes, saving, disableCreate, errorId, onNotesChange, onClose }: SubscriptionExtraFieldsProps) {
  const { t } = useI18n();
  const notesCountId = 'subscription-notes-counter';
  const notesDescribedBy = errorId ? `${notesCountId} ${errorId}` : notesCountId;
  return (
    <>
      <div className="space-y-1">
        <label htmlFor="subscription-notes" className="block text-sm font-medium text-ds-text">
          {t('subscriptionsNotesLabel')}
        </label>
        <textarea id="subscription-notes" rows={2} maxLength={500} value={notes} placeholder={t('subscriptionsNotesPlaceholder')} aria-invalid={Boolean(errorId)} aria-describedby={notesDescribedBy} onChange={(e) => onNotesChange(e.target.value)} className="w-full rounded-control border border-ds-border bg-ds-void/80 p-2.5 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent" />
        <p id={notesCountId} className="text-right text-xs text-ds-muted">{`${notes.length} / 500`}</p>
      </div>
      <ModalFooterButtons isEditing={isEditing} saving={saving} disableCreate={disableCreate} onClose={onClose} />
    </>
  );
}
