import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';

type SubscriptionExtraFieldsProps = {
  isEditing: boolean;
  price: string;
  notes: string;
  saving: boolean;
  disableCreate: boolean;
  errorId?: string;
  onPriceChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onClose: () => void;
};

const FIELD_CLASS =
  'min-h-[40px] w-full rounded-control border border-ds-border bg-ds-void/80 px-3 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent';

function getSubmitKey(saving: boolean, isEditing: boolean): TranslationKey {
  if (saving) return 'subscriptionsSaving';
  return isEditing ? 'subscriptionsSaveEdit' : 'subscriptionsSaveCreate';
}

export function SubscriptionExtraFields({
  isEditing,
  price,
  notes,
  saving,
  disableCreate,
  errorId,
  onPriceChange,
  onNotesChange,
  onClose,
}: SubscriptionExtraFieldsProps) {
  const { t } = useI18n();
  const notesCountId = 'subscription-notes-counter';
  const notesDescribedBy = errorId ? `${notesCountId} ${errorId}` : notesCountId;
  return (
    <>
      <div className="space-y-1">
        <label htmlFor="subscription-price" className="block text-sm font-medium text-ds-text">
          {t('subscriptionsPriceField')}
        </label>
        <input id="subscription-price" type="number" step="0.01" min="0" value={price} placeholder={t('subscriptionsPricePlaceholder')} aria-invalid={Boolean(errorId)} aria-describedby={errorId} onChange={(e) => onPriceChange(e.target.value)} className={FIELD_CLASS} />
      </div>
      <div className="space-y-1">
        <label htmlFor="subscription-notes" className="block text-sm font-medium text-ds-text">
          {t('subscriptionsNotesLabel')}
        </label>
        <textarea id="subscription-notes" rows={3} maxLength={500} value={notes} placeholder={t('subscriptionsNotesPlaceholder')} aria-invalid={Boolean(errorId)} aria-describedby={notesDescribedBy} onChange={(e) => onNotesChange(e.target.value)} className="w-full rounded-control border border-ds-border bg-ds-void/80 p-3 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent" />
        <p id={notesCountId} className="text-right text-xs text-ds-muted">{`${notes.length} / 500`}</p>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-1.5 text-sm font-semibold text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
          {t('subscriptionsCancel')}
        </button>
        <button type="submit" disabled={saving || disableCreate} aria-busy={saving} className="min-h-[40px] rounded-control bg-ds-accent px-4 py-1.5 text-sm font-bold text-ds-ink shadow-neon disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
          {t(getSubmitKey(saving, isEditing))}
        </button>
      </div>
    </>
  );
}
