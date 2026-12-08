import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import type { StreamingService } from '@/types/streamingService';
import type { UserSubscription } from '@/types/subscription';
import { InactivateSubscriptionModal } from './InactivateSubscriptionModal';
import { SubscriptionModal } from './SubscriptionModal';

const ACTIVE_SERVICES: StreamingService[] = [
  { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
];

const INACTIVE_SUB: UserSubscription = {
  id: 'sub-old',
  streamingServiceId: 'svc-1',
  service: { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
  status: 'inactive',
  startDate: '2024-01-10',
  endDate: '2024-06-01',
  renewalPeriod: 'yearly',
  price: 240,
  currency: 'BRL',
  notes: 'Annual',
  createdAt: '',
  updatedAt: '',
};

describe('SubscriptionModal & InactivateSubscriptionModal', () => {
  it('validates create fields, supports pre-ended historical creation, and surfaces server conflict errors', async () => {
    localStorage.setItem('nbw_locale', 'en');
    const user = userEvent.setup();
    const onCreate = vi.fn().mockRejectedValueOnce(new Error('Already active')).mockResolvedValueOnce(undefined);
    render(<I18nProvider><SubscriptionModal isOpen subscription={null} activeServices={ACTIVE_SERVICES} onClose={vi.fn()} onCreate={onCreate} onUpdate={vi.fn()} /></I18nProvider>);
    expect(screen.getByTestId('subscription-end-price-row').className).toContain('sm:grid-cols-2');
    expect(screen.getByLabelText(/notes/i)).toHaveAttribute('rows', '2');
    await user.click(screen.getByRole('button', { name: /create subscription/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/select an active streaming service/i);
    await user.selectOptions(screen.getByLabelText(/streaming service/i), 'svc-1');
    fireEvent.change(screen.getByLabelText(/start date/i), { target: { value: '2024-01-10' } });
    fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: '2024-05-01' } });
    await user.type(screen.getByLabelText(/notes/i), 'Past plan');
    expect(screen.getByText('9 / 500')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /create subscription/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Already active');
    await user.click(screen.getByRole('button', { name: /create subscription/i }));
    expect(onCreate).toHaveBeenLastCalledWith({
      streamingServiceId: 'svc-1', startDate: '2024-01-10', endDate: '2024-05-01', renewalPeriod: 'monthly', price: null, notes: 'Past plan',
    });
  });

  it('locks service & enforces required endDate on inactive edit and validates inactivate date', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn().mockResolvedValue(undefined);
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const { unmount } = render(
      <I18nProvider>
        <SubscriptionModal isOpen subscription={INACTIVE_SUB} activeServices={ACTIVE_SERVICES} onClose={vi.fn()} onCreate={vi.fn()} onUpdate={onUpdate} />
      </I18nProvider>,
    );
    expect(screen.getByText(/cannot be changed/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/end date is required/i);
    unmount();
    render(
      <I18nProvider>
        <InactivateSubscriptionModal subscription={{ ...INACTIVE_SUB, status: 'active', endDate: null, startDate: '2026-03-01' }} onClose={vi.fn()} onConfirm={onConfirm} />
      </I18nProvider>,
    );
    fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: '2026-02-01' } });
    await user.click(screen.getByRole('button', { name: /confirm inactivation/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/earlier than start date/i);
    fireEvent.change(screen.getByLabelText(/end date/i), { target: { value: '2026-03-10' } });
    await user.click(screen.getByRole('button', { name: /confirm inactivation/i }));
    expect(onConfirm).toHaveBeenCalledWith('sub-old', '2026-03-10');
  });
});
