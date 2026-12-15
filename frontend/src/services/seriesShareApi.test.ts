import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/types/api';
import {
  createSeriesShares,
  dismissSeriesShare,
  getSeriesShareSummary,
  listSeriesShareInbox,
  markAllSeriesSharesRead,
  markSeriesShareRead,
} from './seriesShareApi';

describe('seriesShareApi (UT-03)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('calls summary, inbox, create, read, read-all, and dismiss endpoints with locale and normalizes errors', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ unreadCount: 3 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [], unreadCount: 0 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ deliveredCount: 1 }), { status: 201 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ updatedCount: 2 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Missing' } }), { status: 404 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await getSeriesShareSummary('pt-BR')).toEqual({ unreadCount: 3 });
    expect(await listSeriesShareInbox('en')).toEqual({ items: [], unreadCount: 0 });
    expect(await createSeriesShares({ seriesId: 169, recipientUserIds: ['u1'], note: 'Watch!' }, 'en')).toEqual({ deliveredCount: 1 });
    await markSeriesShareRead('s1', 'en');
    expect(await markAllSeriesSharesRead('en')).toEqual({ updatedCount: 2 });
    await dismissSeriesShare('s1', 'en');
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/series-shares/summary?lang=pt-BR');
    await expect(markSeriesShareRead('missing', 'en')).rejects.toBeInstanceOf(ApiClientError);
  });
});
