import type { PoolClient } from 'pg';
import { describe, expect, it } from 'vitest';
import type { WatchStreamingStore } from '../data/watchStreamingRepository';
import type { StreamingService, StreamingServiceStore } from '../types/streamingService';
import type { CreateStoredWatchStreamingInput, SeriesWatchStreaming, UpdateStoredWatchStreamingInput } from '../types/watchStreaming';
import { WatchStreamingService } from './watchStreamingService';

const NETFLIX_ID = 'e92753d9-03e8-4e96-83e8-b3b6c154e007';
const INACTIVE_ID = 'd2c845e9-fa4b-4bc5-af90-9ee45bd3d2f8';
const FIXED_NOW = () => new Date('2026-12-08T12:00:00.000Z');

class InMemoryWatchStreamingStore implements WatchStreamingStore {
  public readonly rows: Array<SeriesWatchStreaming & { userId: string }> = [];
  constructor(private readonly services: StreamingService[]) {}

  async listBySeriesForUser(userId: string, seriesId: number) {
    return this.rows.filter((r) => r.userId === userId && r.seriesId === seriesId);
  }
  async listBySeriesIdsForUser(userId: string, seriesIds: number[]) {
    const map = new Map<number, SeriesWatchStreaming[]>();
    for (const row of this.rows.filter((r) => r.userId === userId && seriesIds.includes(r.seriesId))) {
      const list = map.get(row.seriesId) ?? [];
      list.push(row);
      map.set(row.seriesId, list);
    }
    return map;
  }
  async findByIdForUser(userId: string, seriesId: number, entryId: string) {
    return this.rows.find((r) => r.userId === userId && r.seriesId === seriesId && r.id === entryId) ?? null;
  }
  async create(input: CreateStoredWatchStreamingInput, _dbClient?: PoolClient) {
    const svc = this.services.find((s) => s.id === input.streamingServiceId)!;
    const entry: SeriesWatchStreaming & { userId: string } = {
      ...input, isSubscribed: false, createdAt: '2026-12-08T12:00:00.000Z', updatedAt: '2026-12-08T12:00:00.000Z',
      service: { id: svc.id, name: svc.name, websiteUrl: svc.websiteUrl, logoUrl: svc.logoUrl, isActive: svc.isActive },
    };
    this.rows.push(entry);
    return entry;
  }
  async update(input: UpdateStoredWatchStreamingInput) {
    const idx = this.rows.findIndex((r) => r.userId === input.userId && r.seriesId === input.seriesId && r.id === input.entryId);
    if (idx === -1) return null;
    const svc = this.services.find((s) => s.id === input.streamingServiceId)!;
    this.rows[idx] = { ...this.rows[idx]!, ...input, service: { id: svc.id, name: svc.name, websiteUrl: svc.websiteUrl, logoUrl: svc.logoUrl, isActive: svc.isActive } };
    return this.rows[idx]!;
  }
  async deleteForUser(userId: string, seriesId: number, entryId: string) {
    const idx = this.rows.findIndex((r) => r.userId === userId && r.seriesId === seriesId && r.id === entryId);
    if (idx === -1) return false;
    this.rows.splice(idx, 1);
    return true;
  }
}

function buildServiceFixture() {
  const services: StreamingService[] = [
    { id: NETFLIX_ID, name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
    { id: INACTIVE_ID, name: 'Disney+', websiteUrl: 'https://disneyplus.com', logoUrl: null, countries: ['BR'], isActive: false, createdAt: '', updatedAt: '' },
  ];
  const trackedIds = new Set([169]);
  const service = new WatchStreamingService({
    store: new InMemoryWatchStreamingStore(services),
    streamingServiceStore: { findById: async (id: string) => services.find((s) => s.id === id) ?? null } as StreamingServiceStore,
    watchlistRepo: { findBySeriesId: async (_uid, sid) => (trackedIds.has(sid) ? { seriesId: sid } : null) as never },
    now: FIXED_NOW,
    timeZone: 'America/Sao_Paulo',
  });
  return { services, service };
}

describe('WatchStreamingService (UT-04 to UT-06)', () => {
  it('UT-04: creates watch streaming entry for tracked series + active service and rejects untracked/inactive/missing', async () => {
    const { service } = buildServiceFixture();
    await expect(service.create({ userId: 'u1', seriesId: 999, payload: { streamingServiceId: NETFLIX_ID, watchStatus: 'want_to_watch' } })).rejects.toThrow('watchlist.notFound');
    await expect(service.create({ userId: 'u1', seriesId: 169, payload: { streamingServiceId: INACTIVE_ID, watchStatus: 'want_to_watch' } })).rejects.toThrow('watchStreamings.serviceInactive');
    await expect(service.create({ userId: 'u1', seriesId: 169, payload: { streamingServiceId: '550e8400-e29b-41d4-a716-446655440000', watchStatus: 'want_to_watch' } })).rejects.toThrow('streamingServices.notFound');
    const created = await service.create({ userId: 'u1', seriesId: 169, payload: { streamingServiceId: NETFLIX_ID, watchStatus: 'want_to_watch', startedAt: '2027-01-15' } });
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(created).toMatchObject({ watchStatus: 'want_to_watch', startedAt: '2027-01-15', finishedAt: null });
  });

  it('UT-05, UT-06: updates merged tuple, preserves admin-deactivated service unless switching, hydrates batch map, and deletes', async () => {
    const { services, service } = buildServiceFixture();
    const created = await service.create({ userId: 'u1', seriesId: 169, payload: { streamingServiceId: NETFLIX_ID, watchStatus: 'watching', startedAt: '2026-12-01' } });
    await expect(service.update({ userId: 'u1', seriesId: 169, entryId: created.id })).rejects.toThrow('watchStreamings.invalidUpdate');
    await expect(service.update({ userId: 'u1', seriesId: 169, entryId: created.id, streamingServiceId: INACTIVE_ID })).rejects.toThrow('watchStreamings.serviceInactive');
    services[0]!.isActive = false;
    const finished = await service.update({ userId: 'u1', seriesId: 169, entryId: created.id, streamingServiceId: NETFLIX_ID, watchStatus: 'watched', finishedAt: '2026-12-08' });
    expect(finished).toMatchObject({ watchStatus: 'watched', startedAt: '2026-12-01', finishedAt: '2026-12-08' });
    const seriesIds = [169, 200];
    const batch = await service.getSeriesWatchStreamingsMap('u1', seriesIds);
    expect(batch.get(169)).toHaveLength(1);
    expect(seriesIds).toEqual([169, 200]);
    await expect(service.delete({ userId: 'u2', seriesId: 169, entryId: created.id })).rejects.toThrow('watchStreamings.notFound');
    await service.delete({ userId: 'u1', seriesId: 169, entryId: created.id });
    expect(await service.listForSeries('u1', 169)).toEqual([]);
  });
});
