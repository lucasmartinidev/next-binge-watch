import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';
import type { RenewalPeriod } from '@/types/subscription';
import { SubscriptionExtraFields } from './SubscriptionExtraFields';
import type { SubscriptionFormValues } from './subscriptionValidation';

type SubscriptionFormFieldsProps = {
  isEditing: boolean; isAlreadyInactive: boolean; serviceName: string; activeServices: StreamingService[];
  today: string; values: SubscriptionFormValues; saving: boolean; errorId?: string;
  onChange: (patch: Partial<SubscriptionFormValues>) => void; onClose: () => void;
};

const FIELD_CLASS =
  'min-h-[40px] w-full rounded-control border border-ds-border bg-ds-void/80 px-3 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent';

function ServiceSelectorField({ isEditing, serviceName, activeServices, selectedId, errorId, onSelect }: {
  isEditing: boolean; serviceName: string; activeServices: StreamingService[]; selectedId: string; errorId?: string; onSelect: (id: string) => void;
}) {
  const { t } = useI18n();
  if (isEditing) {
    return (
      <div className="space-y-0.5 rounded-control border border-ds-border bg-ds-void/50 px-3 py-2">
        <p className="text-xs font-semibold text-ds-muted">{t('subscriptionsServiceLabel')}</p>
        <p className="text-sm font-bold text-ds-text">{serviceName}</p>
        <p className="text-xs text-ds-muted">{t('subscriptionsServiceLockedHint')}</p>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <label htmlFor="subscription-service" className="block text-sm font-medium text-ds-text">{t('subscriptionsServiceLabel')}</label>
      <select id="subscription-service" required value={selectedId} aria-invalid={Boolean(errorId)} aria-describedby={errorId} onChange={(e) => onSelect(e.target.value)} className={FIELD_CLASS}>
        <option value="">{t('subscriptionsServicePlaceholder')}</option>
        {activeServices.map((svc) => <option key={svc.id} value={svc.id}>{svc.name}</option>)}
      </select>
      {activeServices.length === 0 ? <p className="text-xs text-amber-200">{t('subscriptionsNoActiveServicesNotice')}</p> : null}
    </div>
  );
}

function EndDateAndPriceRow({ showEndDate, isAlreadyInactive, today, values, errorId, onChange }: {
  showEndDate: boolean; isAlreadyInactive: boolean; today: string; values: SubscriptionFormValues; errorId?: string; onChange: (patch: Partial<SubscriptionFormValues>) => void;
}) {
  const { t } = useI18n();
  const helperId = 'subscription-end-date-helper';
  const endDescribedBy = errorId ? `${helperId} ${errorId}` : helperId;
  const gridClass = showEndDate ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'space-y-1';
  return (
    <div data-testid="subscription-end-price-row" className={gridClass}>
      {showEndDate ? (
        <div className="space-y-1">
          <label htmlFor="subscription-end-date" className="block text-sm font-medium text-ds-text">{t('subscriptionsEndDateField')}</label>
          <input id="subscription-end-date" type="date" required={isAlreadyInactive} min={values.startDate || undefined} max={today} value={values.endDate} aria-invalid={Boolean(errorId)} aria-describedby={endDescribedBy} onChange={(e) => onChange({ endDate: e.target.value })} className={FIELD_CLASS} />
          <p id={helperId} className="text-xs text-ds-muted">{isAlreadyInactive ? t('subscriptionsEndDateRequiredHelper') : t('subscriptionsEndDateHelper')}</p>
        </div>
      ) : null}
      <div className="space-y-1">
        <label htmlFor="subscription-price" className="block text-sm font-medium text-ds-text">{t('subscriptionsPriceField')}</label>
        <input id="subscription-price" type="number" step="0.01" min="0" value={values.price} placeholder={t('subscriptionsPricePlaceholder')} aria-invalid={Boolean(errorId)} aria-describedby={errorId} onChange={(e) => onChange({ price: e.target.value })} className={FIELD_CLASS} />
      </div>
    </div>
  );
}

function StartAndRenewalRow({ today, values, errorId, onChange }: {
  today: string; values: SubscriptionFormValues; errorId?: string; onChange: (patch: Partial<SubscriptionFormValues>) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <label htmlFor="subscription-start-date" className="block text-sm font-medium text-ds-text">{t('subscriptionsStartDateField')}</label>
        <input id="subscription-start-date" type="date" required max={today} value={values.startDate} aria-invalid={Boolean(errorId)} aria-describedby={errorId} onChange={(e) => onChange({ startDate: e.target.value })} className={FIELD_CLASS} />
      </div>
      <div className="space-y-1">
        <label htmlFor="subscription-renewal" className="block text-sm font-medium text-ds-text">{t('subscriptionsRenewalLabel')}</label>
        <select id="subscription-renewal" value={values.renewalPeriod} onChange={(e) => onChange({ renewalPeriod: e.target.value as RenewalPeriod })} className={FIELD_CLASS}>
          <option value="monthly">{t('subscriptionsRenewalMonthly')}</option>
          <option value="yearly">{t('subscriptionsRenewalYearly')}</option>
        </select>
      </div>
    </div>
  );
}

export function SubscriptionFormFields({ isEditing, isAlreadyInactive, serviceName, activeServices, today, values, saving, errorId, onChange, onClose }: SubscriptionFormFieldsProps) {
  return (
    <>
      <ServiceSelectorField isEditing={isEditing} serviceName={serviceName} activeServices={activeServices} selectedId={values.streamingServiceId} errorId={errorId} onSelect={(id) => onChange({ streamingServiceId: id })} />
      <StartAndRenewalRow today={today} values={values} errorId={errorId} onChange={onChange} />
      <EndDateAndPriceRow showEndDate={!isEditing || isAlreadyInactive} isAlreadyInactive={isAlreadyInactive} today={today} values={values} errorId={errorId} onChange={onChange} />
      <SubscriptionExtraFields isEditing={isEditing} notes={values.notes} saving={saving} disableCreate={!isEditing && activeServices.length === 0} errorId={errorId} onNotesChange={(notes) => onChange({ notes })} onClose={onClose} />
    </>
  );
}
