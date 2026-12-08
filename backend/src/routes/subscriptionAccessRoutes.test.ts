import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase } from '../data/testDatabase';
import { getTodayCalendarDate } from '../services/calendarDate';
import { signInAs, signInAsAdmin } from './routeTestAuth';

async function createSecondUserCookie(app: ReturnType<typeof createApp>, adminCookie: string): Promise<string> {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('userb-pass-123', clientSalt);
  await request(app).post('/api/users').set('Cookie', adminCookie).send({
    username: 'sub-user-b', email: 'sub-user-b@example.com', role: 'USER', clientSalt, passwordHash,
  });
  return (await signInAs(app, 'sub-user-b', 'userb-pass-123')).cookie;
}

describe('Subscription Filtering, Catalog Resilience & Isolation (IT-05 to IT-07)', () => {
  let db: DatabaseClient;

  beforeEach(async () => {
    db = await openTestDatabase();
  });

  afterEach(async () => {
    await closeDatabase(db);
  });

  it('IT-05: filters status, orders active-first, and calculates exact summary + activeServiceIds', async () => {
    const app = createApp({ db, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const byName = (name: string) => services.find((item) => item.name === name)!.id;
    await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: byName('Netflix'), startDate: '2026-01-01', renewalPeriod: 'monthly', price: 55.9 });
    await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: byName('Disney+'), startDate: '2026-02-01', renewalPeriod: 'yearly', price: 240 });
    await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: byName('Max'), startDate: '2026-03-01', renewalPeriod: 'monthly' });
    await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: byName('Prime Video'), startDate: '2024-01-01', endDate: '2024-05-01', renewalPeriod: 'monthly', price: 39.9 });
    const inactiveView = await request(app).get('/api/subscriptions?status=inactive').set('Cookie', admin.cookie);
    expect(inactiveView.status).toBe(200);
    expect(inactiveView.body.subscriptions).toHaveLength(1);
    expect(inactiveView.body.summary).toMatchObject({ activeCount: 3, inactiveCount: 1, pricedActiveCount: 2, unpricedActiveCount: 1, estimatedMonthlySpend: 75.9, currency: 'BRL' });
    expect(inactiveView.body.summary.activeServiceIds.sort()).toEqual([byName('Netflix'), byName('Disney+'), byName('Max')].sort());
    const allView = await request(app).get('/api/subscriptions').set('Cookie', admin.cookie);
    expect(allView.body.subscriptions.map((s: { service: { name: string } }) => s.service.name)).toEqual(['Max', 'Disney+', 'Netflix', 'Prime Video']);
  });

  it('IT-06, IT-07: preserves admin-deactivated services on existing contracts, blocks catalog delete 409, and isolates users', async () => {
    const app = createApp({ db, auth: { bcryptRounds: 4 } });
    expect((await request(app).get('/api/subscriptions')).status).toBe(401);
    const admin = await signInAsAdmin(app);
    const userBCookie = await createSecondUserCookie(app, admin.cookie);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const disneyId = services.find((item) => item.name === 'Disney+')!.id;
    const subId = (await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: disneyId, startDate: '2026-01-01', renewalPeriod: 'monthly', price: 43.9 })).body.subscription.id as string;
    await request(app).patch(`/api/admin/streaming-services/${disneyId}`).set('Cookie', admin.cookie).send({ isActive: false });
    expect((await request(app).post('/api/subscriptions').set('Cookie', userBCookie).send({ streamingServiceId: disneyId, startDate: '2026-01-01', renewalPeriod: 'monthly' })).status).toBe(400);
    const blockedDelete = await request(app).delete(`/api/admin/streaming-services/${disneyId}`).set('Cookie', admin.cookie);
    expect(blockedDelete.status).toBe(409);
    const userBList = await request(app).get('/api/subscriptions').set('Cookie', userBCookie);
    expect(userBList.body.subscriptions).toEqual([]);
    expect((await request(app).patch(`/api/subscriptions/${subId}`).set('Cookie', userBCookie).send({ notes: 'hack' })).status).toBe(404);
    expect((await request(app).patch(`/api/subscriptions/${subId}/inactivate`).set('Cookie', userBCookie).send({ endDate: getTodayCalendarDate() })).status).toBe(404);
    expect((await request(app).delete(`/api/subscriptions/${subId}`).set('Cookie', userBCookie)).status).toBe(404);
    const updated = await request(app).patch(`/api/subscriptions/${subId}`).set('Cookie', admin.cookie).send({ notes: 'Still works' });
    expect(updated.body.subscription.service.isActive).toBe(false);
    expect((await request(app).patch(`/api/subscriptions/${subId}/inactivate`).set('Cookie', admin.cookie).send({ endDate: getTodayCalendarDate() })).status).toBe(200);
  });
});
