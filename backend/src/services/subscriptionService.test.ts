import { describe, expect, it } from 'vitest';
import type { SubscriptionStore } from '../data/subscriptionRepository';
import type { StreamingService, StreamingServiceStore } from '../types/streamingService';
import type { CreateStoredSubscriptionInput, InactivateStoredSubscriptionInput, UpdateStoredSubscriptionInput, UserSubscription } from '../types/subscription';
import { SubscriptionService } from './subscriptionService';

const NETFLIX_ID = 'e92753d9-03e8-4e96-83e8-b3b6c154e007';
const INACTIVE_SVC_ID = 'd2c845e9-fa4b-4bc5-af90-9ee45bd3d2f8';
const FIXED_NOW = () => new Date('2026-12-08T02:30:00.000Z');

class InMemorySubStore implements SubscriptionStore {
  public readonly rows: Array<UserSubscription & { userId: string }> = [];
  constructor(private readonly services: StreamingService[]) {}

  async listAllForUser(userId: string) { return this.rows.filter((row) => row.userId === userId); }
  async findByIdForUser(userId: string, id: string) {
    return this.rows.find((row) => row.userId === userId && row.id === id) ?? null;
  }
  async findActiveByUserAndService(userId: string, serviceId: string) {
    return this.rows.find((row) => row.userId === userId && row.streamingServiceId === serviceId && row.status === 'active') ?? null;
  }
  async create(input: CreateStoredSubscriptionInput): Promise<UserSubscription> {
    const svc = this.services.find((item) => item.id === input.streamingServiceId)!;
    const row: UserSubscription & { userId: string } = {
      ...input, service: { id: svc.id, name: svc.name, websiteUrl: svc.websiteUrl, logoUrl: svc.logoUrl, isActive: svc.isActive },
      createdAt: '2026-12-07T23:30:00.000Z', updatedAt: '2026-12-07T23:30:00.000Z',
    };
    this.rows.push(row);
    return row;
  }
  async update(input: UpdateStoredSubscriptionInput): Promise<UserSubscription | null> {
    const row = this.rows.find((item) => item.userId === input.userId && item.id === input.subscriptionId);
    if (!row) return null;
    if (input.startDate !== undefined) row.startDate = input.startDate;
    if (input.endDate !== undefined) row.endDate = input.endDate;
    if (input.renewalPeriod !== undefined) row.renewalPeriod = input.renewalPeriod;
    if (input.price !== undefined) row.price = input.price;
    if (input.notes !== undefined) row.notes = input.notes;
    return row;
  }
  async inactivate(input: InactivateStoredSubscriptionInput): Promise<UserSubscription | null> {
    const row = this.rows.find((item) => item.userId === input.userId && item.id === input.subscriptionId && item.status === 'active');
    if (!row) return null;
    row.status = 'inactive';
    row.endDate = input.endDate;
    return row;
  }
  async deleteForUser(userId: string, id: string): Promise<boolean> {
    const idx = this.rows.findIndex((item) => item.userId === userId && item.id === id);
    if (idx === -1) return false;
    this.rows.splice(idx, 1);
    return true;
  }
}

function buildFixture() {
  const services: StreamingService[] = [
    { id: NETFLIX_ID, name: 'Netflix', websiteUrl: 'https://netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
    { id: INACTIVE_SVC_ID, name: 'Disney+', websiteUrl: 'https://disneyplus.com', logoUrl: null, countries: ['BR'], isActive: false, createdAt: '', updatedAt: '' },
  ];
  const streamingServiceStore = { findById: async (id: string) => services.find((item) => item.id === id) ?? null } as StreamingServiceStore;
  const service = new SubscriptionService({ store: new InMemorySubStore(services), streamingServiceStore, now: FIXED_NOW, timeZone: 'America/Sao_Paulo' });
  return { services, service };
}

describe('SubscriptionService (UT-05 to UT-09)', () => {
  it('UT-05, UT-06: creates active/inactive entries, rejects missing/inactive service, blocks duplicate active, allows history', async () => {
    const { service } = buildFixture();
    await expect(service.create({ userId: 'u1', streamingServiceId: '550e8400-e29b-41d4-a716-446655440000', startDate: '2026-12-07', renewalPeriod: 'monthly' })).rejects.toThrow('streamingServices.notFound');
    await expect(service.create({ userId: 'u1', streamingServiceId: INACTIVE_SVC_ID, startDate: '2026-12-07', renewalPeriod: 'monthly' })).rejects.toThrow('subscriptions.serviceInactive');
    const hist = await service.create({ userId: 'u1', streamingServiceId: NETFLIX_ID, startDate: '2025-01-01', endDate: '2025-06-01', renewalPeriod: 'monthly' });
    expect(hist.status).toBe('inactive');
    const active = await service.create({ userId: 'u1', streamingServiceId: NETFLIX_ID, startDate: '2026-12-07', renewalPeriod: 'monthly', price: 55.9, notes: '  HD  ' });
    expect(active).toMatchObject({ status: 'active', currency: 'BRL', notes: 'HD', price: 55.9 });
    await expect(service.create({ userId: 'u1', streamingServiceId: NETFLIX_ID, startDate: '2026-12-07', renewalPeriod: 'yearly' })).rejects.toThrow('subscriptions.alreadyActive');
  });

  it('UT-07, UT-08, UT-09: updates fields, blocks reactivation/active endDate, inactivates (even if service deactivated), lists & deletes', async () => {
    const { services, service } = buildFixture();
    const active = await service.create({ userId: 'u1', streamingServiceId: NETFLIX_ID, startDate: '2026-03-01', renewalPeriod: 'monthly', price: 55.9 });
    await expect(service.update({ userId: 'u1', subscriptionId: active.id })).rejects.toThrow('subscriptions.invalidUpdate');
    await expect(service.update({ userId: 'u1', subscriptionId: active.id, endDate: '2026-06-01' })).rejects.toThrow('subscriptions.useInactivateEndpoint');
    const edited = await service.update({ userId: 'u1', subscriptionId: active.id, price: null, notes: '' });
    expect(edited).toMatchObject({ price: null, notes: null });
    services[0].isActive = false;
    const inactivated = await service.inactivate({ userId: 'u1', subscriptionId: active.id, endDate: '2026-12-07' });
    expect(inactivated.status).toBe('inactive');
    await expect(service.inactivate({ userId: 'u1', subscriptionId: active.id, endDate: '2026-12-07' })).rejects.toThrow('subscriptions.alreadyInactive');
    await expect(service.update({ userId: 'u1', subscriptionId: active.id, endDate: null })).rejects.toThrow('subscriptions.cannotReactivate');
    await expect(service.update({ userId: 'u1', subscriptionId: active.id, startDate: '2026-12-08' })).rejects.toThrow('subscriptions.futureStartDate');
    await expect(service.update({ userId: 'u1', subscriptionId: active.id, endDate: '2026-06-01' })).resolves.toMatchObject({ endDate: '2026-06-01' });
    await expect(service.update({ userId: 'u1', subscriptionId: active.id, startDate: '2026-07-01' })).rejects.toThrow('subscriptions.endDateBeforeStart');
    expect((await service.listForUser({ userId: 'u1', status: 'inactive' })).subscriptions).toHaveLength(1);
    await expect(service.delete({ userId: 'u2', subscriptionId: active.id })).rejects.toThrow('subscriptions.notFound');
    await service.delete({ userId: 'u1', subscriptionId: active.id });
    expect((await service.listForUser({ userId: 'u1' })).subscriptions).toHaveLength(0);
  });
});
