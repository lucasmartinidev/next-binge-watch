import { ExternalLink, MonitorPlay, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StreamingServiceLogo } from '@/components/streaming/StreamingServiceLogo';
import { useI18n } from '@/hooks/useI18n';
import type { ProfileSubscriptionItem, ProfileVisibility } from '@/types/userProfile';
import { ProfileVisibilityBadge } from './ProfileVisibilityBadge';

type ProfileSubscriptionsCardProps = {
  subscriptions: ProfileSubscriptionItem[];
  visibility?: ProfileVisibility;
  isOwner?: boolean;
};

function ProfileSubscriptionRow({ sub }: { sub: ProfileSubscriptionItem }) {
  const { t } = useI18n();
  return (
    <li className="flex items-center justify-between gap-3 rounded-control border border-ds-border/80 bg-ds-elevated/70 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <StreamingServiceLogo name={sub.streamingService.name} logoUrl={sub.streamingService.logoUrl} size="sm" />
        <span className="truncate text-sm font-semibold text-ds-text">{sub.streamingService.name}</span>
      </div>
      <a
        href={sub.streamingService.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${sub.streamingService.name} - ${t('profileSubscriptionOpenSite')}`}
        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-control border border-ds-border px-2.5 py-1 text-xs font-semibold text-ds-accent hover:border-ds-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
      >
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </li>
  );
}

export function ProfileSubscriptionsCard({ subscriptions, visibility, isOwner }: ProfileSubscriptionsCardProps) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="profile-subs-heading" className="rounded-panel border border-ds-border bg-ds-surface/85 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="profile-subs-heading" className="inline-flex items-center gap-2 font-display text-lg font-bold text-ds-text">
          <MonitorPlay className="h-5 w-5 text-ds-accent" aria-hidden="true" />
          <span>{t('profileSubscriptionsHeading')}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {isOwner ? (
            <Link to="/subscriptions" className="inline-flex min-h-[36px] items-center gap-1.5 rounded-control border border-ds-border bg-ds-elevated/80 px-3 py-1 text-xs font-semibold text-ds-accent hover:border-ds-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('profileManageSubscriptions')}</span>
            </Link>
          ) : null}
          {visibility ? <ProfileVisibilityBadge visibility={visibility} /> : null}
        </div>
      </div>
      {subscriptions.length === 0 ? (
        <p className="text-sm text-ds-muted">{t('profileSubscriptionsEmpty')}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => <ProfileSubscriptionRow key={sub.id} sub={sub} />)}
        </ul>
      )}
    </section>
  );
}
