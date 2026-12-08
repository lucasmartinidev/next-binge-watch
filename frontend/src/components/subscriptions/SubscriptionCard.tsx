import { ExternalLink, Pencil, PowerOff, Trash2 } from 'lucide-react';
import { StreamingServiceLogo } from '@/components/streaming/StreamingServiceLogo';
import { useI18n } from '@/hooks/useI18n';
import type { UserSubscription } from '@/types/subscription';
import { formatBrlCurrency, formatCalendarDate } from './subscriptionValidation';

type SubscriptionCardProps = {
  subscription: UserSubscription;
  busy: boolean;
  onEdit: (subscription: UserSubscription) => void;
  onInactivate: (subscription: UserSubscription) => void;
  onRequestDelete: (subscription: UserSubscription) => void;
};

function CardHeader({ subscription }: { subscription: UserSubscription }) {
  const { t } = useI18n();
  const isActive = subscription.status === 'active';
  const statusClass = isActive
    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
    : 'border-slate-500/50 bg-slate-500/15 text-slate-300';
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <StreamingServiceLogo name={subscription.service.name} logoUrl={subscription.service.logoUrl} size="md" />
        <div className="min-w-0">
          <a href={subscription.service.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={`${subscription.service.name} — ${t('subscriptionsOpenWebsite')}`} className="inline-flex max-w-full items-center gap-1.5 font-display text-base font-bold text-ds-text hover:text-ds-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
            <span className="truncate">{subscription.service.name}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs font-semibold">
            <span className={`rounded border px-2 py-0.5 ${statusClass}`}>{isActive ? t('subscriptionsStatusActive') : t('subscriptionsStatusInactive')}</span>
            <span className="rounded border border-ds-accent/40 bg-ds-accent/10 px-2 py-0.5 text-ds-accent">
              {subscription.renewalPeriod === 'yearly' ? t('subscriptionsRenewalYearly') : t('subscriptionsRenewalMonthly')}
            </span>
            {!subscription.service.isActive ? <span className="rounded border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 text-amber-200">{t('subscriptionsServiceInactiveBadge')}</span> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function CardMetadata({ subscription }: { subscription: UserSubscription }) {
  const { locale, t } = useI18n();
  const periodSuffix = subscription.renewalPeriod === 'yearly' ? t('subscriptionsPerYearSuffix') : t('subscriptionsPerMonthSuffix');
  const priceText = subscription.price === null ? t('subscriptionsNoPrice') : `${formatBrlCurrency(subscription.price, locale)}${periodSuffix}`;
  return (
    <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
      <div><dt className="text-ds-muted">{t('subscriptionsStartDateLabel')}</dt><dd className="font-medium text-ds-text">{formatCalendarDate(subscription.startDate, locale)}</dd></div>
      {subscription.endDate ? <div><dt className="text-ds-muted">{t('subscriptionsEndDateLabel')}</dt><dd className="font-medium text-ds-text">{formatCalendarDate(subscription.endDate, locale)}</dd></div> : null}
      <div><dt className="text-ds-muted">{t('subscriptionsPriceLabel')}</dt><dd className="font-medium text-ds-text">{priceText}</dd></div>
    </dl>
  );
}

function CardActions({ subscription, busy, onEdit, onInactivate, onRequestDelete }: SubscriptionCardProps) {
  const { t } = useI18n();
  const btn = 'min-h-[38px] inline-flex items-center gap-1.5 rounded-control border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent';
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button type="button" disabled={busy} onClick={() => onEdit(subscription)} aria-label={`${t('subscriptionsActionEdit')} ${subscription.service.name}`} className={`${btn} border-ds-border text-ds-text hover:bg-ds-elevated`}>
        <Pencil className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('subscriptionsActionEdit')}</span>
      </button>
      {subscription.status === 'active' ? (
        <button type="button" disabled={busy} onClick={() => onInactivate(subscription)} aria-label={`${t('subscriptionsActionInactivate')} ${subscription.service.name}`} className={`${btn} border-amber-500/40 text-amber-200 hover:bg-amber-500/15`}>
          <PowerOff className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('subscriptionsActionInactivate')}</span>
        </button>
      ) : null}
      <button type="button" disabled={busy} onClick={() => onRequestDelete(subscription)} aria-label={`${t('subscriptionsActionDelete')} ${subscription.service.name}`} className={`${btn} border-rose-500/40 text-rose-200 hover:bg-rose-500/15`}>
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('subscriptionsActionDelete')}</span>
      </button>
    </div>
  );
}

export function SubscriptionCard({ subscription, busy, onEdit, onInactivate, onRequestDelete }: SubscriptionCardProps) {
  return (
    <li className="min-w-0 space-y-3 rounded-card border border-ds-border bg-ds-surface p-4 shadow-card">
      <CardHeader subscription={subscription} />
      <CardMetadata subscription={subscription} />
      {subscription.notes ? <p className="break-words text-sm text-ds-muted">{subscription.notes}</p> : null}
      <CardActions subscription={subscription} busy={busy} onEdit={onEdit} onInactivate={onInactivate} onRequestDelete={onRequestDelete} />
    </li>
  );
}
