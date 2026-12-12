import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';

export function ProfileNotFoundState() {
  const { t } = useI18n();
  return (
    <section className="mx-auto max-w-lg rounded-panel border border-ds-border bg-ds-surface p-8 text-center">
      <h1 className="font-display text-2xl font-bold text-ds-text">{t('profileNotFoundTitle')}</h1>
      <p className="mt-2 text-sm text-ds-muted">{t('profileNotFoundBody')}</p>
      <Link to="/" className="mt-5 inline-flex min-h-[40px] items-center rounded-control bg-ds-accent px-4 py-2 text-sm font-bold text-ds-ink">
        {t('backHome')}
      </Link>
    </section>
  );
}

export function ProfileErrorState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <section role="alert" className="mx-auto max-w-lg rounded-panel border border-rose-500/40 bg-rose-500/10 p-6 text-center">
      <p className="text-sm text-rose-200">{error ?? t('genericError')}</p>
      <button type="button" onClick={onRetry} className="mt-4 min-h-[40px] rounded-control border border-ds-border px-4 py-2 text-sm font-semibold text-ds-text">
        {t('retry')}
      </button>
    </section>
  );
}

export function ProfilePrivateNotice() {
  const { t } = useI18n();
  return (
    <section className="flex items-center gap-3 rounded-panel border border-ds-border bg-ds-surface/75 p-5 text-sm text-ds-muted">
      <Lock className="h-4 w-4 shrink-0 text-ds-accent" aria-hidden="true" />
      <p>{t('profilePrivateNotice')}</p>
    </section>
  );
}
