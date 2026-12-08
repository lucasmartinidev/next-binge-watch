import { useI18n } from '@/hooks/useI18n';
import type { StreamingService } from '@/types/streamingService';
import type { RenewalPeriod } from '@/types/subscription';
import { SubscriptionExtraFields } from './SubscriptionExtraFields';
import type { SubscriptionFormValues } from './subscriptionValidation';

type SubscriptionFormFieldsProps = {
  isEditing: boolean;
  isAlreadyInactive: boolean;
  serviceName: string;
  activeServices: StreamingService[];
  today: string;
  values: SubscriptionFormValues;
  saving: boolean;
  errorId?: string;
  onChange: (patch: Partial<SubscriptionFormValues>) => void;
  onClose: () => void;
};

const FIELD_CLASS =
  'min-h-[40px] w-full rounded-control border border-ds-border bg-ds-void/80 px-3 text-sm text-ds-text placeholder:text-ds-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent';

function ServiceSelectorField({ isEditing, serviceName, activeServices, selectedId, errorId, onSelect }: {
  isEditing: boolean; serviceName: string; activeServices: StreamingService[]; selectedId: string; errorId?: string; onSelect: (id: string) => void;
}) {
  const { t } = useI18n();
  if (isEditing) {
    return (
      <div className="space-y-1 rounded-control border border-ds-border bg-ds-void/50 px-3 py-2">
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

function EndDateField({ isAlreadyInactive, minDate, maxDate, value, errorId, onChange }: {
  isAlreadyInactive: boolean; minDate: string | undefined; maxDate: string; value: string; errorId?: string; onChange: (val: string) => void;
}) {
  const { t } = useI18n();
  const helperId = 'subscription-end-date-helper';
  const describedBy = errorId ? `${helperId} ${errorId}` : helperId;
  return (
    <div className="space-y-1">
      <label htmlFor="subscription-end-date" className="block text-sm font-medium text-ds-text">{t('subscriptionsEndDateField')}</label>
      <input id="subscription-end-date" type="date" required={isAlreadyInactive} min={minDate} max={maxDate} value={value} aria-invalid={Boolean(errorId)} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} className={FIELD_CLASS} />
      <p id={helperId} className="text-xs text-ds-muted">{isAlreadyInactive ? t('subscriptionsEndDateRequiredHelper') : t('subscriptionsEndDateHelper')}</p>
    </div>
  );
}

function ContractDatesFields({ isAlreadyInactive, showEndDate, today, values, errorId, onChange }: {
  isAlreadyInactive: boolean; showEndDate: boolean; today: string; values: SubscriptionFormValues; errorId?: string; onChange: (patch: Partial<SubscriptionFormValues>) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
      {showEndDate ? <EndDateField isAlreadyInactive={isAlreadyInactive} minDate={values.startDate || undefined} maxDate={today} value={values.endDate} errorId={errorId} onChange={(endDate) => onChange({ endDate })} /> : null}
    </div>
  );
}

export function SubscriptionFormFields({ isEditing, isAlreadyInactive, serviceName, activeServices, today, values, saving, errorId, onChange, onClose }: SubscriptionFormFieldsProps) {
  return (
    <>
      <ServiceSelectorField isEditing={isEditing} serviceName={serviceName} activeServices={activeServices} selectedId={values.streamingServiceId} errorId={errorId} onSelect={(id) => onChange({ streamingServiceId: id })} />
      <ContractDatesFields isAlreadyInactive={isAlreadyInactive} showEndDate={!isEditing || isAlreadyInactive} today={today} values={values} errorId={errorId} onChange={onChange} />
      <SubscriptionExtraFields isEditing={isEditing} price={values.price} notes={values.notes} saving={saving} disableCreate={!isEditing && activeServices.length === 0} errorId={errorId} onPriceChange={(price) => onChange({ price })} onNotesChange={(notes) => onChange({ notes })} onClose={onClose} />
    </>
  );
}
