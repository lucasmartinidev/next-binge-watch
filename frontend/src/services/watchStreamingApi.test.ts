import { afterEach, describe, expect, it, vi } from 'vitest';
import { updateSeriesLists } from './listService';
import {
  createSeriesWatchStreaming,
  deleteSeriesWatchStreaming,
  listSeriesWatchStreamings,
  updateSeriesWatchStreaming,
} from './watchStreamingApi';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const SAMPLE_ENTRY = {
  id: 'c4f1d2e3-8a7b-4c6d-9e5f-1029384756ab',
  seriesId: 42,
  streamingServiceId: '550e8400-e29b-41d4-a716-446655440000',
  service: { id: '550e8400-e29b-41d4-a716-446655440000', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, isActive: true },
  isSubscribed: true,
  watchStatus: 'watching' as const,
  startedAt: '2026-12-01',
  finishedAt: null,
  createdAt: '2026-12-07T22:00:00.000Z',
  updatedAt: '2026-12-07T22:00:00.000Z',
};

describe('watchStreamingApi & listService (UT-07)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls GET, POST, PATCH, and DELETE /api/series/:seriesId/watch-streamings with locale', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonRes({ entries: [SAMPLE_ENTRY] }))
      .mockResolvedValueOnce(jsonRes({ entry: SAMPLE_ENTRY }, 201))
      .mockResolvedValueOnce(jsonRes({ entry: { ...SAMPLE_ENTRY, watchStatus: 'watched', finishedAt: '2026-12-07' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const listed = await listSeriesWatchStreamings(42, 'en');
    expect(listed).toEqual([SAMPLE_ENTRY]);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/series/42/watch-streamings?lang=en');
    const created = await createSeriesWatchStreaming(42, { streamingServiceId: SAMPLE_ENTRY.streamingServiceId, watchStatus: 'watching', startedAt: '2026-12-01' }, 'pt-BR');
    expect(created.id).toBe(SAMPLE_ENTRY.id);
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('/api/series/42/watch-streamings?lang=pt-BR');
    expect(fetchSpy.mock.calls[1]?.[1]?.method).toBe('POST');
    const updated = await updateSeriesWatchStreaming({ seriesId: 42, entryId: SAMPLE_ENTRY.id }, { watchStatus: 'watched', finishedAt: '2026-12-07' }, 'en');
    expect(updated.watchStatus).toBe('watched');
    expect(fetchSpy.mock.calls[2]?.[0]).toBe(`/api/series/42/watch-streamings/${SAMPLE_ENTRY.id}?lang=en`);
    expect(fetchSpy.mock.calls[2]?.[1]?.method).toBe('PATCH');
    await deleteSeriesWatchStreaming(42, SAMPLE_ENTRY.id, 'pt-BR');
    expect(fetchSpy.mock.calls[3]?.[0]).toBe(`/api/series/42/watch-streamings/${SAMPLE_ENTRY.id}?lang=pt-BR`);
    expect(fetchSpy.mock.calls[3]?.[1]?.method).toBe('DELETE');
  });

  it('forwards optional watchStreaming inside updateSeriesLists without breaking omission', async () => {
    const responseBody = {
      seriesId: 42,
      tracking: { inWatchlist: true, status: 'watching', watchedEpisodes: 0, totalEpisodes: 10, progressPercent: 0, nextEpisode: null },
      lists: [],
      watchStreamings: [SAMPLE_ENTRY],
    };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonRes(responseBody))
      .mockResolvedValueOnce(jsonRes({ ...responseBody, watchStreamings: [] }));
    const withStreaming = await updateSeriesLists(42, {
      primaryStatus: 'watching',
      customListIds: [],
      watchStreaming: { streamingServiceId: SAMPLE_ENTRY.streamingServiceId, watchStatus: 'watching', startedAt: '2026-12-01' },
    }, 'en');
    expect(withStreaming.watchStreamings).toEqual([SAMPLE_ENTRY]);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/series/42/lists?lang=en');
    expect(JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body))).toMatchObject({
      primaryStatus: 'watching',
      watchStreaming: { streamingServiceId: SAMPLE_ENTRY.streamingServiceId, watchStatus: 'watching', startedAt: '2026-12-01' },
    });
    const withoutStreaming = await updateSeriesLists(42, { primaryStatus: 'want_to_watch', customListIds: [] }, 'pt-BR');
    expect(withoutStreaming.watchStreamings).toEqual([]);
    expect(JSON.parse(String(fetchSpy.mock.calls[1]?.[1]?.body)).watchStreaming).toBeUndefined();
  });
});
