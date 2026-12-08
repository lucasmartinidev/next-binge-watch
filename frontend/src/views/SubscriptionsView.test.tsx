import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import * as catalogApi from '@/services/streamingServiceApi';
import * as subApi from '@/services/subscriptionApi';
import type { SubscriptionStatusFilter, UserSubscription } from '@/types/subscription';
import { SubscriptionsView } from './SubscriptionsView';

vi.mock('@/services/streamingServiceApi', () => ({ listActiveStreamingServices: vi.fn() }));
vi.mock('@/services/subscriptionApi', () => ({
  listSubscriptions: vi.fn(), createSubscription: vi.fn(), updateSubscription: vi.fn(), inactivateSubscription: vi.fn(), deleteSubscription: vi.fn(),
}));

const ACTIVE_SERVICES = [
  { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://www.netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
];

function seedSubscriptions(): UserSubscription[] {
  return [
    {
      id: 'sub-1', streamingServiceId: 'svc-1', renewalPeriod: 'monthly', status: 'active', startDate: '2026-01-15', endDate: null,
      price: 55.9, currency: 'BRL', notes: 'Standard', createdAt: '', updatedAt: '',
      service: { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://www.netflix.com', logoUrl: null, isActive: true },
    },
    {
      id: 'sub-2', streamingServiceId: 'svc-2', renewalPeriod: 'yearly', status: 'inactive', startDate: '2024-01-01', endDate: '2024-12-01',
      price: 240, currency: 'BRL', notes: null, createdAt: '', updatedAt: '',
      service: { id: 'svc-2', name: 'Disney+', websiteUrl: 'https://www.disneyplus.com', logoUrl: null, isActive: false },
    },
  ];
}

function mockListFilter(items: UserSubscription[], status: SubscriptionStatusFilter) {
  const activeCount = items.filter((i) => i.status === 'active').length;
  return {
    subscriptions: status === 'all' ? items : items.filter((item) => item.status === status),
    summary: { activeCount, inactiveCount: items.length - activeCount, pricedActiveCount: activeCount, unpricedActiveCount: 0, estimatedMonthlySpend: 55.9, currency: 'BRL' as const, activeServiceIds: ['svc-1'] },
  };
}

describe('SubscriptionsView (UT-12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('nbw_locale', 'en');
    vi.mocked(catalogApi.listActiveStreamingServices).mockResolvedValue(ACTIVE_SERVICES);
  });

  it('filters status tabs, displays catalog-inactive badge, and supports creating active plans', async () => {
    const user = userEvent.setup();
    let items = seedSubscriptions();
    vi.mocked(subApi.listSubscriptions).mockImplementation(async (status) => mockListFilter(items, status));
    vi.mocked(subApi.createSubscription).mockImplementation(async (input) => {
      const created: UserSubscription = { ...items[0]!, id: 'sub-3', price: input.price ?? null, startDate: input.startDate, service: { id: 'svc-1', name: 'Max', websiteUrl: 'https://max.com', logoUrl: null, isActive: true } };
      items = [created, ...items];
      return created;
    });
    render(<I18nProvider><MemoryRouter><SubscriptionsView /></MemoryRouter></I18nProvider>);
    expect(await screen.findByText('Catalog inactive')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Inactive (1)' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Inactivate Disney+' })).not.toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /add subscription/i }));
    await user.selectOptions(screen.getByLabelText(/streaming service/i), 'svc-1');
    fireEvent.change(screen.getByLabelText(/start date/i), { target: { value: '2026-03-01' } });
    await user.click(screen.getByRole('button', { name: /create subscription/i }));
    await user.click(screen.getByRole('tab', { name: 'Active (2)' }));
    expect(await screen.findByText('Max')).toBeInTheDocument();
  });

  it('edits active notes, inactivates with mandatory endDate, and deletes subscription', async () => {
    const user = userEvent.setup();
    let items = seedSubscriptions();
    vi.mocked(subApi.listSubscriptions).mockImplementation(async (status) => mockListFilter(items, status));
    vi.mocked(subApi.updateSubscription).mockImplementation(async (id, patch) => {
      items = items.map((x) => (x.id === id ? { ...x, notes: patch.notes ?? null } : x));
      return items[0]!;
    });
    vi.mocked(subApi.inactivateSubscription).mockImplementation(async (id, endDate) => {
      items = items.map((x) => (x.id === id ? { ...x, status: 'inactive', endDate } : x));
      return items[0]!;
    });
    vi.mocked(subApi.deleteSubscription).mockImplementation(async (id) => { items = items.filter((x) => x.id !== id); });
    render(<I18nProvider><MemoryRouter><SubscriptionsView /></MemoryRouter></I18nProvider>);
    await user.click(await screen.findByRole('button', { name: 'Edit Netflix' }));
    await user.clear(screen.getByLabelText(/notes/i));
    await user.type(screen.getByLabelText(/notes/i), '4K upgrade');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText('4K upgrade')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Inactivate Netflix' }));
    fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: '2026-06-01' } });
    await user.click(screen.getByRole('button', { name: /confirm inactivation/i }));
    expect(await screen.findByRole('tab', { name: 'Inactive (2)' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete Disney+' }));
    await user.click(screen.getByRole('button', { name: /delete subscription/i }));
    await waitFor(() => expect(screen.queryByText('Disney+')).not.toBeInTheDocument());
  });
});
