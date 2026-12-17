import { MonitorPlay, Shield, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';

export function ProfileAdminCard() {
  const { t } = useI18n();
  return (
    <section aria-labelledby="profile-admin-heading" data-testid="profile-admin-card" className="rounded-panel border border-ds-border/80 bg-ds-surface/70 p-5">
      <h2 id="profile-admin-heading" className="mb-3 inline-flex items-center gap-2 font-display text-base font-bold text-ds-text">
        <Shield className="h-4 w-4 text-ds-accent" aria-hidden="true" />
        <span>{t('profileAdminHeading')}</span>
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/admin/users" className="flex items-start gap-3 rounded-control border border-ds-border/70 bg-ds-elevated/50 p-3.5 transition hover:border-ds-accent/50 hover:bg-ds-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
          <Users className="mt-0.5 h-4 w-4 shrink-0 text-ds-accent" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ds-text">{t('navUsers')}</p>
            <p className="text-xs text-ds-muted">{t('profileAdminUsersDesc')}</p>
          </div>
        </Link>
        <Link to="/admin/streaming-services" className="flex items-start gap-3 rounded-control border border-ds-border/70 bg-ds-elevated/50 p-3.5 transition hover:border-ds-accent/50 hover:bg-ds-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
          <MonitorPlay className="mt-0.5 h-4 w-4 shrink-0 text-ds-accent" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ds-text">{t('navStreamingServices')}</p>
            <p className="text-xs text-ds-muted">{t('profileAdminStreamingsDesc')}</p>
          </div>
        </Link>
      </div>
    </section>
  );
}
