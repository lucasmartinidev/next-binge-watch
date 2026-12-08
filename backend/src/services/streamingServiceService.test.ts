import { describe, expect, it } from 'vitest';
import { AppError } from '../types/error';
import type { AdminListStreamingServicesFilter, CreateStoredStreamingServiceInput, StreamingService, StreamingServiceStore, UpdateStoredStreamingServicePatch } from '../types/streamingService';
import { StreamingServiceService } from './streamingServiceService';

function matchesStatus(isActive: boolean, status?: AdminListStreamingServicesFilter['status']): boolean {
  if (status === 'active') return isActive;
  if (status === 'inactive') return !isActive;
  return true;
}

class InMemoryStreamingServiceStore implements StreamingServiceStore {
  public readonly items: StreamingService[] = [];
  public blockedIds = new Set<string>();

  async listActive(): Promise<StreamingService[]> {
    return this.items.filter((item) => item.isActive).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  }

  async listAdmin(filter: AdminListStreamingServicesFilter): Promise<StreamingService[]> {
    const q = (filter.query ?? '').toLowerCase();
    return this.items
      .filter((item) => matchesStatus(item.isActive, filter.status) && (!q || item.name.toLowerCase().includes(q)))
      .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  }

  async findById(id: string): Promise<StreamingService | null> { return this.items.find((item) => item.id === id) ?? null; }
  async findByLowerName(lowerName: string): Promise<StreamingService | null> { return this.items.find((item) => item.name.toLowerCase() === lowerName) ?? null; }

  async create(input: CreateStoredStreamingServiceInput): Promise<StreamingService> {
    const created: StreamingService = { ...input, isActive: true, createdAt: '2026-12-07T12:00:00.000Z', updatedAt: '2026-12-07T12:00:00.000Z' };
    this.items.push(created);
    return created;
  }

  async update(id: string, patch: UpdateStoredStreamingServicePatch): Promise<StreamingService | null> {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const prev = this.items[index];
    const next: StreamingService = { ...prev, ...patch, logoUrl: patch.logoUrl === undefined ? prev.logoUrl : patch.logoUrl, updatedAt: '2026-12-07T13:00:00.000Z' };
    this.items[index] = next;
    return next;
  }

  async deleteById(id: string): Promise<boolean> {
    if (this.blockedIds.has(id)) throw new AppError('CONFLICT', 'streamingServices.inUse');
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    this.items.splice(index, 1);
    return true;
  }
}

describe('StreamingServiceService', () => {
  it('UT-05: creates service with UUID and default BR countries, and rejects case-insensitive duplicate', async () => {
    const service = new StreamingServiceService(new InMemoryStreamingServiceStore());
    const created = await service.create({ actorUserId: 'admin-1', name: '  Viki Rakuten ', websiteUrl: 'https://www.viki.com' });
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(created).toMatchObject({ name: 'Viki Rakuten', websiteUrl: 'https://www.viki.com', logoUrl: null, countries: ['BR'], isActive: true });
    await expect(service.create({ actorUserId: 'admin-1', name: 'viki rakuten', websiteUrl: 'https://viki.com' })).rejects.toThrow('streamingServices.nameTaken');
  });

  it('UT-06: updates partial fields, clears logoUrl, rejects empty patch, missing ID, invalid boolean, and conflicts', async () => {
    const service = new StreamingServiceService(new InMemoryStreamingServiceStore());
    const first = await service.create({ actorUserId: 'admin-1', name: 'MUBI', websiteUrl: 'https://mubi.com', logoUrl: 'https://mubi.com/logo.png' });
    const second = await service.create({ actorUserId: 'admin-1', name: 'Max', websiteUrl: 'https://max.com' });
    const updated = await service.update({ actorUserId: 'admin-1', serviceId: first.id, websiteUrl: 'https://www.mubi.com', logoUrl: '', countries: ['br', 'us'], isActive: false });
    expect(updated).toMatchObject({ websiteUrl: 'https://www.mubi.com', logoUrl: null, countries: ['BR', 'US'], isActive: false });
    await expect(service.update({ actorUserId: 'admin-1', serviceId: first.id })).rejects.toThrow('streamingServices.invalidUpdate');
    await expect(service.update({ actorUserId: 'admin-1', serviceId: first.id, isActive: 'no' })).rejects.toThrow('streamingServices.invalidUpdate');
    await expect(service.update({ actorUserId: 'admin-1', serviceId: '550e8400-e29b-41d4-a716-446655440000', name: 'New' })).rejects.toThrow('streamingServices.notFound');
    await expect(service.update({ actorUserId: 'admin-1', serviceId: first.id, name: second.name.toLowerCase() })).rejects.toThrow('streamingServices.nameTaken');
  });

  it('UT-07: deletes unused service, rejects missing ID, and propagates inUse conflict', async () => {
    const store = new InMemoryStreamingServiceStore();
    const service = new StreamingServiceService(store);
    const created = await service.create({ actorUserId: 'admin-1', name: 'Looke', websiteUrl: 'https://www.looke.com.br' });
    store.blockedIds.add(created.id);
    await expect(service.delete({ actorUserId: 'admin-1', serviceId: created.id })).rejects.toThrow('streamingServices.inUse');
    store.blockedIds.delete(created.id);
    await service.delete({ actorUserId: 'admin-1', serviceId: created.id });
    expect(store.items).toHaveLength(0);
    await expect(service.delete({ actorUserId: 'admin-1', serviceId: created.id })).rejects.toThrow('streamingServices.notFound');
  });

  it('UT-08: delegates listActive and listAdmin with trimmed query and status filters', async () => {
    const service = new StreamingServiceService(new InMemoryStreamingServiceStore());
    const alpha = await service.create({ actorUserId: 'admin-1', name: 'Alpha', websiteUrl: 'https://alpha.test' });
    await service.create({ actorUserId: 'admin-1', name: 'Beta', websiteUrl: 'https://beta.test' });
    await service.update({ actorUserId: 'admin-1', serviceId: alpha.id, isActive: false });
    expect((await service.listActive()).map((item) => item.name)).toEqual(['Beta']);
    expect((await service.listAdmin({ status: 'inactive', query: ' alp ' })).map((item) => item.name)).toEqual(['Alpha']);
    expect((await service.listAdmin({})).map((item) => item.name)).toEqual(['Beta', 'Alpha']);
  });
});
