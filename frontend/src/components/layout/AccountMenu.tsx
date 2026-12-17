import { LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useI18n } from '@/hooks/useI18n';
import { UserAccountDropdown } from './UserAccountDropdown';

export function AccountMenu() {
  const { user, isAuthenticated } = useAuth();
  const { t } = useI18n();
  if (!isAuthenticated || !user) {
    return (
      <Link to="/login" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-ds-accent/50 bg-ds-accent/15 px-3.5 py-1.5 text-sm font-semibold text-ds-accent hover:bg-ds-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-accent">
        <LogIn className="h-4 w-4" aria-hidden="true" />
        <span>{t('navSignIn')}</span>
      </Link>
    );
  }
  return <UserAccountDropdown user={user} />;
}
