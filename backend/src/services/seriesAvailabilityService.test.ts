import { describe, expect, it } from 'vitest';
import type { SeriesAvailabilityStore } from '../data/seriesAvailabilityRepository';
import { AppError } from '../types/error';
import type { CreateStoredSeriesAvailabilityInput, StoredSeriesAvailability, UpdateStoredSeriesAvailabilityInput } from '../types/seriesAvailability';
import type { StreamingService, StreamingServiceStore } from '../types/streamingService';
import { SeriesAvailabilityService } from './seriesAvailabilityService';

const NETFLIX: StreamingService = { id: '550e8400-e29b-41d4-a716-446655440000', name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' };
const OLD_SVC: StreamingService = { id: '660e8400-e29b-41d4-a716-446655440000', name: 'OldTV', websiteUrl: 'https://old.example', logoUrl: null, countries: ['BR'], isActive: false, createdAt: '', updatedAt: '' };

function createInMemoryStore(rows: StoredSeriesAvailability[], svcs: Map<string, StreamingService>): SeriesAvailabilityStore {
  return {
    async listBySeries(seriesId, _viewer, country) { return rows.filter((r) => r.seriesId === seriesId && (!country || r.countryCode === country)); },
    async findByIdForSeries(seriesId, id) { return rows.find((r) => r.seriesId === seriesId && r.id === id) ?? null; },
    async create(input: CreateStoredSeriesAvailabilityInput) {
      if (input.availableTo === null && rows.some((r) => r.seriesId === input.seriesId && r.streamingServiceId === input.streamingServiceId && r.countryCode === input.countryCode && r.availableTo === null)) {
        throw new AppError('CONFLICT', 'seriesAvailability.duplicateOpenEntry');
      }
      const svc = svcs.get(input.streamingServiceId)!;
      const created: StoredSeriesAvailability = { id: input.id, seriesId: input.seriesId, streamingServiceId: input.streamingServiceId, service: { id: svc.id, name: svc.name, websiteUrl: svc.websiteUrl, logoUrl: null, isActive: svc.isActive }, countryCode: input.countryCode, availableFrom: input.availableFrom, availableTo: input.availableTo, dubbedLanguages: input.dubbedLanguages, subtitleLanguages: input.subtitleLanguages, subtitledOnly: input.subtitledOnly, isSubscribed: false, createdByUserId: input.createdByUserId, createdByUsername: 'creator', createdAt: '', updatedAt: '' };
      rows.push(created);
      return created;
    },
    async update(input: UpdateStoredSeriesAvailabilityInput) {
      const idx = rows.findIndex((r) => r.id === input.entryId && r.seriesId === input.seriesId);
      if (idx < 0) return null;
      const svc = svcs.get(input.streamingServiceId)!;
      rows[idx] = { ...rows[idx], streamingServiceId: input.streamingServiceId, service: { id: svc.id, name: svc.name, websiteUrl: svc.websiteUrl, logoUrl: null, isActive: svc.isActive }, countryCode: input.countryCode, availableFrom: input.availableFrom, availableTo: input.availableTo, dubbedLanguages: input.dubbedLanguages, subtitleLanguages: input.subtitleLanguages, subtitledOnly: input.subtitledOnly };
      return rows[idx];
    },
    async deleteById(seriesId, id) {
      const idx = rows.findIndex((r) => r.seriesId === seriesId && r.id === id);
      if (idx < 0) return false;
      rows.splice(idx, 1);
      return true;
    },
  };
}

function makeDeps() {
  const rows: StoredSeriesAvailability[] = [];
  const svcs = new Map<string, StreamingService>([[NETFLIX.id, NETFLIX], [OLD_SVC.id, OLD_SVC]]);
  const store = createInMemoryStore(rows, svcs);
  const streamingServiceStore = { async findById(id: string) { return svcs.get(id) ?? null; } } as unknown as StreamingServiceStore;
  const service = new SeriesAvailabilityService({ store, streamingServiceStore, tvmaze: { async getShowWithEmbeds(id: number) { return id === 169 ? ({ id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/shows/169' } as never) : null; } }, now: () => new Date('2026-12-08T12:00:00Z'), timeZone: 'UTC' });
  return { service, rows };
}

describe('SeriesAvailabilityService (UT-03, UT-04)', () => {
  it('UT-03: verifies TVmaze show, active catalog service, generates UUID, and rejects open-ended duplicates', async () => {
    const { service } = makeDeps();
    const actor = { id: 'u1', role: 'USER' as const };
    await expect(service.create({ seriesId: 999999, actor, payload: { streamingServiceId: NETFLIX.id } })).rejects.toMatchObject({ messageKey: 'series.notFound' });
    await expect(service.create({ seriesId: 169, actor, payload: { streamingServiceId: OLD_SVC.id } })).rejects.toMatchObject({ messageKey: 'seriesAvailability.serviceInactive' });
    const created = await service.create({ seriesId: 169, actor, payload: { streamingServiceId: NETFLIX.id, availableFrom: '2026-01-01' } });
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/i);
    await expect(service.create({ seriesId: 169, actor, payload: { streamingServiceId: NETFLIX.id } })).rejects.toMatchObject({ code: 'CONFLICT', messageKey: 'seriesAvailability.duplicateOpenEntry' });
  });

  it('UT-04: enforces creator/ADMIN ownership on update/delete and preserves deactivated service unless switched', async () => {
    const { service, rows } = makeDeps();
    const creator = { id: 'u1', role: 'USER' as const };
    const other = { id: 'u2', role: 'USER' as const };
    const admin = { id: 'a1', role: 'ADMIN' as const };
    const created = await service.create({ seriesId: 169, actor: creator, payload: { streamingServiceId: NETFLIX.id } });
    rows[0].service.isActive = false;
    await expect(service.update({ seriesId: 169, entryId: created.id, actor: other, availableTo: '2026-12-31' })).rejects.toMatchObject({ code: 'FORBIDDEN', messageKey: 'seriesAvailability.forbidden' });
    await expect(service.delete({ seriesId: 169, entryId: created.id, actor: other })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(service.update({ seriesId: 169, entryId: created.id, actor: creator, streamingServiceId: OLD_SVC.id })).rejects.toMatchObject({ messageKey: 'seriesAvailability.serviceInactive' });
    const edited = await service.update({ seriesId: 169, entryId: created.id, actor: creator, availableTo: '2026-12-31' });
    expect(edited.availableTo).toBe('2026-12-31');
    await service.delete({ seriesId: 169, entryId: created.id, actor: admin });
    expect(await service.listForSeries({ seriesId: 169 })).toEqual([]);
  });
});
