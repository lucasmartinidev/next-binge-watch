import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchCollaborations, suggestCollaborationPeople } from './collaborationService';

describe('collaborationService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls GET /api/collaborations/people with query, limit, and lang', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ query: 'bryan', total: 0, items: [] }), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const res = await suggestCollaborationPeople({ query: 'bryan', limit: 5, locale: 'pt-BR' });
    expect(res.total).toBe(0);
    const [url] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/api/collaborations/people?q=bryan&limit=5&lang=pt-BR');
  });

  it('calls POST /api/collaborations/search with personIds body and lang', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ selectedPeople: [], total: 0, items: [], partialData: false, failedPersonIds: [] }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    await searchCollaborations({ personIds: [1, 2], locale: 'en' });
    const [url, init] = fetchMock.mock.calls[0];
    const initObj = init as { method?: string; body?: string };
    expect(String(url)).toContain('/api/collaborations/search?lang=en');
    expect(initObj.method).toBe('POST');
    expect(initObj.body).toBe(JSON.stringify({ personIds: [1, 2] }));
  });
});
