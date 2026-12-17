import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Header } from '@/components/layout/Header';
import { AuthContext } from '@/hooks/authContextValue';
import { I18nProvider } from '@/i18n/I18nContext';
import type { Locale } from '@/types/locale';
import type { SubscriptionSummary } from '@/types/subscription';
import { SubscriptionSummaryCard } from './SubscriptionSummaryCard';

const POPULATED_SUMMARY: SubscriptionSummary = {
  activeCount: 3,
  inactiveCount: 1,
  pricedActiveCount: 2,
  unpricedActiveCount: 1,
  estimatedMonthlySpend: 75.9,
  currency: 'BRL',
  activeServiceIds: ['s1', 's2', 's3'],
};

function renderInLocale(locale: Locale, isAuthenticated: boolean) {
  localStorage.setItem('nbw_locale', locale);
  const user = isAuthenticated ? { id: 'u1', username: 'viewer', email: 'v@e.com', role: 'USER' as const, isActive: true, createdAt: '' } : null;
  return render(
    <AuthContext.Provider value={{ user, loading: false, isAuthenticated, login: vi.fn(), loginAsDev: vi.fn(), logout: vi.fn(), refreshSession: vi.fn() }}>
      <I18nProvider>
        <MemoryRouter>
          <Header />
          <SubscriptionSummaryCard summary={POPULATED_SUMMARY} />
        </MemoryRouter>
      </I18nProvider>
    </AuthContext.Provider>,
  );
}

describe('SubscriptionSummaryCard & Header (UT-11)', () => {
  it('formats active count, BRL spend, priced note, and Header account menu link in en and pt-BR', async () => {
    const user = userEvent.setup();
    const { unmount } = renderInLocale('en', true);
    expect(screen.getByTestId('header-primary-row')).toBeInTheDocument();
    expect(screen.queryByTestId('header-account-row')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('account-menu-trigger'));
    expect(screen.getByRole('menuitem', { name: 'Subscriptions' })).toHaveAttribute('href', '/subscriptions');
    expect(screen.getByTestId('subscriptions-summary-active-count')).toHaveTextContent('3');
    expect(screen.getByTestId('subscriptions-summary-monthly-spend').textContent).toMatch(/R\$\s?75\.90/);
    expect(screen.getByTestId('subscriptions-summary-priced-note')).toHaveTextContent('2 of 3 active plans include a recorded price');
    unmount();
    renderInLocale('pt-BR', false);
    expect(screen.queryByTestId('account-menu-trigger')).not.toBeInTheDocument();
    expect(screen.queryByTestId('header-account-row')).not.toBeInTheDocument();
    expect(screen.getByTestId('subscriptions-summary-monthly-spend').textContent).toMatch(/R\$\s?75,90/);
    expect(screen.getByTestId('subscriptions-summary-priced-note')).toHaveTextContent('2 de 3 planos ativos possuem valor informado');
    localStorage.clear();
  });

  it('shows unpriced prompt when there are zero active subscriptions', () => {
    localStorage.setItem('nbw_locale', 'en');
    render(
      <I18nProvider>
        <SubscriptionSummaryCard summary={{ activeCount: 0, inactiveCount: 0, pricedActiveCount: 0, unpricedActiveCount: 0, estimatedMonthlySpend: 0, currency: 'BRL', activeServiceIds: [] }} />
      </I18nProvider>,
    );
    expect(screen.getByTestId('subscriptions-summary-priced-note')).toHaveTextContent(/add plan prices/i);
  });
});
