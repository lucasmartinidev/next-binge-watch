import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createStreamingService,
  deleteStreamingService,
  listActiveStreamingServices,
  listAdminStreamingServices,
  updateStreamingService,
} from './streamingServiceApi';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const SAMPLE_SERVICE = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Viki Rakuten',
  websiteUrl: 'https://www.viki.com',
  logoUrl: null,
  countries: ['BR'],
  isActive: true,
  createdAt: '2026-12-07T22:00:00.000Z',
  updatedAt: '2026-12-07T22:00:00.000Z',
};

describe('streamingServiceApi (UT-09)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls public active list endpoint with locale query parameter', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonRes({ services: [SAMPLE_SERVICE] }));
    const services = await listActiveStreamingServices('pt-BR');
    expect(services).toEqual([SAMPLE_SERVICE]);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/streaming-services?lang=pt-BR',
      expect.objectContaining({ method: 'GET', credentials: 'include' }),
    );
  });

  it('builds admin list query string with status, trimmed search q, and locale', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonRes({ services: [] }))
      .mockResolvedValueOnce(jsonRes({ services: [SAMPLE_SERVICE] }));
    await listAdminStreamingServices({ status: 'all', query: '   ' }, 'en');
    await listAdminStreamingServices({ status: 'inactive', query: '  viki ' }, 'pt-BR');
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/admin/streaming-services?lang=en');
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('/api/admin/streaming-services?status=inactive&q=viki&lang=pt-BR');
  });

  it('sends POST, PATCH, and DELETE requests with JSON envelopes and credentials', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonRes({ service: SAMPLE_SERVICE }, 201))
      .mockResolvedValueOnce(jsonRes({ service: { ...SAMPLE_SERVICE, isActive: false } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const created = await createStreamingService({ name: 'Viki Rakuten', websiteUrl: 'https://www.viki.com' }, 'en');
    expect(created.id).toBe(SAMPLE_SERVICE.id);
    expect(fetchSpy.mock.calls[0]).toEqual([
      '/api/admin/streaming-services?lang=en',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ Accept: 'application/json', 'Content-Type': 'application/json' }),
      }),
    ]);
    const updated = await updateStreamingService(SAMPLE_SERVICE.id, { isActive: false }, 'pt-BR');
    expect(updated.isActive).toBe(false);
    expect(fetchSpy.mock.calls[1]?.[0]).toBe(`/api/admin/streaming-services/${SAMPLE_SERVICE.id}?lang=pt-BR`);
    expect(fetchSpy.mock.calls[1]?.[1]?.method).toBe('PATCH');
    await deleteStreamingService(SAMPLE_SERVICE.id, 'en');
    expect(fetchSpy.mock.calls[2]?.[0]).toBe(`/api/admin/streaming-services/${SAMPLE_SERVICE.id}?lang=en`);
    expect(fetchSpy.mock.calls[2]?.[1]?.method).toBe('DELETE');
  });
});
