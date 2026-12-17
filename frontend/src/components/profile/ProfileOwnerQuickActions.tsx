import { CreditCard, KeyRound, Share2, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';

function QuickActionTile({ to, icon, title, description }: { to: string; icon: ReactNode; title: string; description: string }) {
  return (
    <Link
      to={to}
      className="group flex flex-col gap-2 rounded-control border border-ds-border/80 bg-ds-elevated/60 p-4 transition hover:border-ds-accent/60 hover:bg-ds-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
    >
      <div className="flex items-center gap-2.5 text-ds-text">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ds-accent/35 bg-ds-accent/15 text-ds-accent group-hover:bg-ds-accent/25">
          {icon}
        </span>
        <span className="text-sm font-semibold">{title}</span>
      </div>
      <p className="text-xs leading-relaxed text-ds-muted">{description}</p>
    </Link>
  );
}

export function ProfileOwnerQuickActions() {
  const { t } = useI18n();
  return (
    <section aria-labelledby="profile-quick-actions-heading" data-testid="profile-owner-quick-actions" className="rounded-panel border border-ds-border bg-ds-surface/85 p-5">
      <h2 id="profile-quick-actions-heading" className="mb-4 font-display text-lg font-bold text-ds-text">{t('profileQuickActionsHeading')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickActionTile to="/subscriptions" icon={<CreditCard className="h-4 w-4" aria-hidden="true" />} title={t('navSubscriptions')} description={t('profileQuickSubDesc')} />
        <QuickActionTile to="/account/password" icon={<KeyRound className="h-4 w-4" aria-hidden="true" />} title={t('navChangePassword')} description={t('profileQuickPasswordDesc')} />
        <QuickActionTile to="/friends" icon={<Users className="h-4 w-4" aria-hidden="true" />} title={t('navFriends')} description={t('profileQuickFriendsDesc')} />
        <QuickActionTile to="/shared" icon={<Share2 className="h-4 w-4" aria-hidden="true" />} title={t('navSharedWithMe')} description={t('profileQuickSharedDesc')} />
      </div>
    </section>
  );
}
