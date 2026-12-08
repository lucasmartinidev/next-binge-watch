import { useId, useState, type FormEvent } from 'react';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';
import type { CreateSubscriptionInput, UpdateSubscriptionInput, UserSubscription } from '@/types/subscription';
import { SubscriptionFormFields } from './SubscriptionFormFields';
import {
  getLocalTodayDate,
  parsePriceInput,
  validateSubscriptionForm,
  type SubscriptionFormValues,
} from './subscriptionValidation';

type SubscriptionModalProps = {
  isOpen: boolean;
  subscription: UserSubscription | null;
  activeServices: StreamingService[];
  onClose: () => void;
  onCreate: (input: CreateSubscriptionInput) => Promise<void>;
  onUpdate: (subscriptionId: string, patch: UpdateSubscriptionInput) => Promise<void>;
};

function initialFormValues(subscription: UserSubscription | null, today: string): SubscriptionFormValues {
  if (!subscription) {
    return { streamingServiceId: '', startDate: today, endDate: '', renewalPeriod: 'monthly', price: '', notes: '' };
  }
  return {
    streamingServiceId: subscription.streamingServiceId,
    startDate: subscription.startDate,
    endDate: subscription.endDate ?? '',
    renewalPeriod: subscription.renewalPeriod,
    price: subscription.price === null ? '' : String(subscription.price),
    notes: subscription.notes ?? '',
  };
}

async function submitSubscription(
  subscription: UserSubscription | null,
  values: SubscriptionFormValues,
  handlers: Pick<SubscriptionModalProps, 'onCreate' | 'onUpdate'>,
): Promise<void> {
  const parsedPrice = parsePriceInput(values.price);
  const normalizedPrice = parsedPrice === 'invalid' ? null : parsedPrice;
  const normalizedNotes = values.notes.trim() ? values.notes.trim() : null;
  if (!subscription) {
    const trimmedEnd = values.endDate.trim();
    await handlers.onCreate({
      streamingServiceId: values.streamingServiceId,
      startDate: values.startDate,
      endDate: trimmedEnd ? trimmedEnd : null,
      renewalPeriod: values.renewalPeriod,
      price: normalizedPrice,
      notes: normalizedNotes,
    });
    return;
  }
  const patch: UpdateSubscriptionInput = { startDate: values.startDate, renewalPeriod: values.renewalPeriod, price: normalizedPrice, notes: normalizedNotes };
  if (subscription.status === 'inactive') patch.endDate = values.endDate;
  await handlers.onUpdate(subscription.id, patch);
}

export function SubscriptionModal({ isOpen, subscription, activeServices, onClose, onCreate, onUpdate }: SubscriptionModalProps) {
  const { t } = useI18n();
  const titleId = useId();
  const today = getLocalTodayDate();
  const [values, setValues] = useState<SubscriptionFormValues>(() => initialFormValues(subscription, today));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEscapeKey(isOpen && !saving, onClose);
  if (!isOpen) return null;
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateSubscriptionForm(values, { isEditing: Boolean(subscription), isAlreadyInactive: subscription?.status === 'inactive', today }, t);
    if (validationError) { setError(validationError); return; }
    setError(null);
    setSaving(true);
    try { await submitSubscription(subscription, values, { onCreate, onUpdate }); onClose(); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : t('genericError')); }
    finally { setSaving(false); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card border border-ds-border bg-ds-surface p-6 shadow-card space-y-4">
        <h2 id={titleId} className="font-display text-xl font-bold text-ds-text">{subscription ? t('subscriptionsEditTitle') : t('subscriptionsCreateTitle')}</h2>
        {error ? <p id="subscription-form-error" role="alert" className="rounded-control border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-sm text-rose-200">{error}</p> : null}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5" noValidate>
          <SubscriptionFormFields isEditing={Boolean(subscription)} isAlreadyInactive={subscription?.status === 'inactive'} serviceName={subscription?.service.name ?? ''} activeServices={activeServices} today={today} values={values} saving={saving} errorId={error ? 'subscription-form-error' : undefined} onChange={(patch) => setValues((prev) => ({ ...prev, ...patch }))} onClose={onClose} />
        </form>
      </div>
    </div>
  );
}
