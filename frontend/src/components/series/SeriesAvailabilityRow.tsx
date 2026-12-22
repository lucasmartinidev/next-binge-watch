import { Pencil, Trash2 } from 'lucide-react';
import { StreamingServiceLogo } from '@/components/streaming/StreamingServiceLogo';
import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/i18n/en';
import type { Locale } from '@/types/locale';
import type { SeriesStreamingAvailability } from '@/types/seriesAvailability';
import { AvailabilityLanguageBadges } from './AvailabilityLanguageBadges';
import { formatAvailabilityDate, isLeavingInFuture } from './seriesAvailabilityUtils';

type SeriesAvailabilityRowProps = {
  entry: SeriesStreamingAvailability;
  busy: boolean;
  onEdit: (entry: SeriesStreamingAvailability) => void;
  onDelete: (entry: SeriesStreamingAvailability) => void;
};

function buildAvailabilityMeta(entry: SeriesStreamingAvailability, locale: Locale, t: (key: TranslationKey) => string): string {
  const parts: string[] = [];
  if (entry.availableFrom) parts.push(`${t('availabilityFromPrefix')}: ${formatAvailabilityDate(entry.availableFrom, locale)}`);
  if (entry.availableTo && !isLeavingInFuture(entry)) {
    parts.push(`${t('availabilityUntilPrefix')}: ${formatAvailabilityDate(entry.availableTo, locale)}`);
  }
  if (parts.length === 0 && entry.availabilityStatus === 'current' && !entry.availableTo) {
    parts.push(t('availabilityOpenEndedLabel'));
  }
  parts.push(`${t('availabilityAddedByPrefix')}: ${entry.createdByUsername ?? t('availabilityFormerUser')}`);
  return parts.join(' · ');
}

function AvailabilityBadges({ entry }: { entry: SeriesStreamingAvailability }) {
  const { locale, t } = useI18n();
  const leaving = isLeavingInFuture(entry);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <a href={entry.service.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={`${entry.service.name} — ${t('availabilityOpenWebsite')}`} className="truncate text-sm font-semibold text-ds-text underline decoration-ds-border underline-offset-2 hover:text-ds-accent">{entry.service.name}</a>
      <span className="rounded-chip border border-ds-border bg-ds-surface/80 px-2 py-0.5 text-[11px] font-semibold uppercase text-ds-text">{entry.countryCode}</span>
      {entry.availabilityStatus === 'current' ? <span className="rounded-chip border border-ds-accent/35 bg-ds-accent/10 px-2 py-0.5 text-[11px] font-semibold text-ds-accent">{t('availabilityCurrentBadge')}</span> : null}
      {entry.isSubscribed ? <span className="rounded-chip border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">{t('availabilitySubscribedBadge')}</span> : null}
      {leaving && entry.availableTo ? <span className="rounded-chip border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">{`${t('availabilityLeavingOnPrefix')} ${formatAvailabilityDate(entry.availableTo, locale)}`}</span> : null}
      {entry.availabilityStatus === 'upcoming' ? <span className="rounded-chip border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-200">{t('availabilityUpcomingBadge')}</span> : null}
      {entry.availabilityStatus === 'past' ? <span className="rounded-chip border border-ds-border bg-white/5 px-2 py-0.5 text-[11px] font-medium text-ds-muted">{t('availabilityPastBadge')}</span> : null}
      {!entry.service.isActive ? <span className="rounded-chip border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">{t('availabilityCatalogInactiveBadge')}</span> : null}
    </div>
  );
}

export function SeriesAvailabilityRow({ entry, busy, onEdit, onDelete }: SeriesAvailabilityRowProps) {
  const { locale, t } = useI18n();
  const targetLabel = `${entry.service.name} (${entry.countryCode})`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-ds-border bg-ds-elevated/70 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <StreamingServiceLogo name={entry.service.name} logoUrl={entry.service.logoUrl} size="sm" />
        <div className="min-w-0 space-y-1">
          <AvailabilityBadges entry={entry} />
          <AvailabilityLanguageBadges
            dubbedLanguages={entry.dubbedLanguages}
            subtitleLanguages={entry.subtitleLanguages}
            subtitledOnly={entry.subtitledOnly}
          />
          <p className="text-xs text-ds-muted">{buildAvailabilityMeta(entry, locale, t)}</p>
        </div>
      </div>
      {entry.canManage ? (
        <div className="flex items-center gap-2">
          <button type="button" disabled={busy} onClick={() => onEdit(entry)} aria-label={`${t('availabilityEditAction')} ${targetLabel}`} className="inline-flex items-center gap-1 rounded-control border border-ds-border px-2.5 py-1.5 text-xs font-medium text-ds-text hover:bg-white/10 disabled:opacity-50"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('availabilityEditAction')}</span></button>
          <button type="button" disabled={busy} onClick={() => onDelete(entry)} aria-label={`${t('availabilityDeleteAction')} ${targetLabel}`} className="inline-flex items-center gap-1 rounded-control border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /><span>{t('availabilityDeleteAction')}</span></button>
        </div>
      ) : null}
    </li>
  );
}
