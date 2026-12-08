import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EN_DICTIONARY } from '@/i18n/en';
import { I18nContext } from '@/i18n/i18nContextValue';
import * as streamingServiceApi from '@/services/streamingServiceApi';
import * as subscriptionApi from '@/services/subscriptionApi';
import type { UserListSummary } from '@/types/list';
import { ListMembershipModal } from './ListMembershipModal';

const ALL_LISTS: UserListSummary[] = [
  { id: 'p-want', name: 'Want to Watch', description: null, entityType: 'series', systemKey: 'want_to_watch', isSystem: true, icon: 'bookmark', color: 'cyan', tags: [], itemCount: 0, updatedAt: '' },
  { id: 'p-watching', name: 'Watching', description: null, entityType: 'series', systemKey: 'watching', isSystem: true, icon: 'play', color: 'violet', tags: [], itemCount: 0, updatedAt: '' },
];

const SERVICES = [
  { id: 'svc-1', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
  { id: 'svc-2', name: 'Viki Rakuten', websiteUrl: 'https://viki.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
];

function renderModal(onSave: (payload: unknown) => Promise<void>) {
  return render(
    <I18nContext.Provider value={{ locale: 'en', t: (key) => EN_DICTIONARY[key], dictionary: EN_DICTIONARY, setLocale: async () => {} }}>
      <ListMembershipModal isOpen entityType="series" entityTitle="Signal" allLists={ALL_LISTS} currentListIds={[]} onClose={vi.fn()} onSave={onSave} />
    </I18nContext.Provider>,
  );
}

describe('ListMembershipModal streaming integration (UT-10)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('groups subscribed platforms first, validates dates inline, and saves atomically with optional streaming', async () => {
    const user = userEvent.setup();
    vi.spyOn(streamingServiceApi, 'listActiveStreamingServices').mockResolvedValue(SERVICES);
    vi.spyOn(subscriptionApi, 'listSubscriptions').mockResolvedValue({
      subscriptions: [],
      summary: { activeCount: 1, inactiveCount: 0, pricedActiveCount: 0, unpricedActiveCount: 1, estimatedMonthlySpend: 0, currency: 'BRL', activeServiceIds: ['svc-2'] },
    });
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderModal(onSave);
    await user.click(screen.getByRole('radio', { name: 'Watching' }));
    await user.click(screen.getByRole('button', { name: 'Add streaming platform (optional)' }));
    const select = await screen.findByLabelText('Streaming platform');
    await waitFor(() => expect(screen.getByRole('option', { name: 'Viki Rakuten' })).toBeInTheDocument());
    const optgroups = select.querySelectorAll('optgroup');
    expect(optgroups).toHaveLength(2);
    expect(optgroups[0]?.label).toBe('My Active Subscriptions');
    expect(optgroups[1]?.label).toBe('Other Services');
    expect(screen.getByLabelText('Watch status')).toHaveValue('watching');
    await user.selectOptions(select, 'svc-2');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Start date is required for this watch status.');
    expect(onSave).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Start date'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledWith({
      primaryStatus: 'watching',
      customListIds: [],
      watchStreaming: { streamingServiceId: 'svc-2', watchStatus: 'watching', startedAt: '2026-12-01', finishedAt: null },
    });
  });
});
