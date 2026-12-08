import { useId, useState, type FormEvent } from 'react';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { UserSubscription } from '@/types/subscription';
import { getLocalTodayDate, validateInactivateDate } from './subscriptionValidation';

type InactivateSubscriptionModalProps = {
  subscription: UserSubscription | null;
  onClose: () => void;
  onConfirm: (subscriptionId: string, endDate: string) => Promise<void>;
};

type InactivateFormProps = {
  startDate: string;
  today: string;
  endDate: string;
  saving: boolean;
  hasError: boolean;
  onEndDateChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
};

function InactivateForm({ startDate, today, endDate, saving, hasError, onEndDateChange, onClose, onSubmit }: InactivateFormProps) {
  const { t } = useI18n();
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-1">
        <label htmlFor="inactivate-end-date" className="block text-sm font-medium text-ds-text">{t('subscriptionsInactivateEndDateLabel')}</label>
        <input id="inactivate-end-date" type="date" required min={startDate} max={today} value={endDate} aria-invalid={hasError} aria-describedby={hasError ? 'inactivate-form-error' : undefined} onChange={(e) => onEndDateChange(e.target.value)} className="min-h-[40px] w-full rounded-control border border-ds-border bg-ds-void/80 px-3 text-sm text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent" />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="min-h-[40px] rounded-control border border-ds-border px-4 py-1.5 text-sm font-semibold text-ds-muted hover:text-ds-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{t('subscriptionsCancel')}</button>
        <button type="submit" disabled={saving} aria-busy={saving} className="min-h-[40px] rounded-control bg-amber-400 px-4 py-1.5 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">{saving ? t('subscriptionsSaving') : t('subscriptionsInactivateConfirm')}</button>
      </div>
    </form>
  );
}

export function InactivateSubscriptionModal({ subscription, onClose, onConfirm }: InactivateSubscriptionModalProps) {
  const { t } = useI18n();
  const titleId = useId();
  const today = getLocalTodayDate();
  const [endDate, setEndDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEscapeKey(Boolean(subscription) && !saving, onClose);
  if (!subscription) return null;
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateInactivateDate(endDate, { startDate: subscription.startDate, today }, t);
    if (validationError) { setError(validationError); return; }
    setError(null);
    setSaving(true);
    try { await onConfirm(subscription.id, endDate.trim()); onClose(); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : t('genericError')); }
    finally { setSaving(false); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-card border border-ds-border bg-ds-surface p-6 shadow-card space-y-4">
        <h2 id={titleId} className="font-display text-xl font-bold text-ds-text">{`${t('subscriptionsInactivateTitle')} (${subscription.service.name})`}</h2>
        <p className="text-sm text-ds-muted">{t('subscriptionsInactivateBody')}</p>
        {error ? <p id="inactivate-form-error" role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{error}</p> : null}
        <InactivateForm startDate={subscription.startDate} today={today} endDate={endDate} saving={saving} hasError={Boolean(error)} onEndDateChange={setEndDate} onClose={onClose} onSubmit={(e) => void handleSubmit(e)} />
      </div>
    </div>
  );
}
