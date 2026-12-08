import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSeriesAvailability,
  deleteSeriesAvailability,
  listSeriesAvailability,
  updateSeriesAvailability,
} from './seriesAvailabilityApi';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const SAMPLE_ENTRY = {
  id: 'd4e5f6a7-8b9c-4d0e-9f1a-1029384756ab',
  seriesId: 169,
  streamingServiceId: '550e8400-e29b-41d4-a716-446655440000',
  service: { id: '550e8400-e29b-41d4-a716-446655440000', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
  countryCode: 'BR',
  availableFrom: '2026-01-01',
  availableTo: null,
  availabilityStatus: 'current' as const,
  isSubscribed: true,
  canManage: true,
  createdByUsername: 'lucas',
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
};

describe('seriesAvailabilityApi (UT-05)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends GET (with and without country), POST, PATCH, and DELETE with expected query params and bodies', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonRes({ entries: [SAMPLE_ENTRY] }))
      .mockResolvedValueOnce(jsonRes({ entries: [SAMPLE_ENTRY] }))
      .mockResolvedValueOnce(jsonRes({ entry: SAMPLE_ENTRY }, 201))
      .mockResolvedValueOnce(jsonRes({ entry: { ...SAMPLE_ENTRY, availableTo: '2026-12-31' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await listSeriesAvailability(169, 'en')).toEqual([SAMPLE_ENTRY]);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/series/169/streaming-availability?lang=en');
    await listSeriesAvailability(169, 'pt-BR', { country: 'us' });
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('/api/series/169/streaming-availability?country=US&lang=pt-BR');
    const created = await createSeriesAvailability(169, { streamingServiceId: SAMPLE_ENTRY.streamingServiceId, countryCode: 'BR' }, 'pt-BR');
    expect(created.id).toBe(SAMPLE_ENTRY.id);
    expect(fetchSpy.mock.calls[2]?.[0]).toBe('/api/series/169/streaming-availability?lang=pt-BR');
    expect(fetchSpy.mock.calls[2]?.[1]?.method).toBe('POST');
    expect(JSON.parse(String(fetchSpy.mock.calls[2]?.[1]?.body))).toEqual({ streamingServiceId: SAMPLE_ENTRY.streamingServiceId, countryCode: 'BR' });
    const updated = await updateSeriesAvailability({ seriesId: 169, entryId: SAMPLE_ENTRY.id }, { availableTo: '2026-12-31' }, 'en');
    expect(updated.availableTo).toBe('2026-12-31');
    expect(fetchSpy.mock.calls[3]?.[0]).toBe(`/api/series/169/streaming-availability/${SAMPLE_ENTRY.id}?lang=en`);
    expect(fetchSpy.mock.calls[3]?.[1]?.method).toBe('PATCH');
    await deleteSeriesAvailability(169, SAMPLE_ENTRY.id, 'pt-BR');
    expect(fetchSpy.mock.calls[4]?.[0]).toBe(`/api/series/169/streaming-availability/${SAMPLE_ENTRY.id}?lang=pt-BR`);
    expect(fetchSpy.mock.calls[4]?.[1]?.method).toBe('DELETE');
  });
});
