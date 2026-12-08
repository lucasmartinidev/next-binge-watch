import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase } from '../data/testDatabase';
import { getTodayCalendarDate } from '../services/calendarDate';
import { signInAsAdmin } from './routeTestAuth';

function tomorrowFrom(ymd: string): string {
  const date = new Date(`${ymd}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

describe('Subscription Lifecycle HTTP Integration (IT-01 to IT-04)', () => {
  let db: DatabaseClient;

  beforeEach(async () => {
    db = await openTestDatabase();
  });

  afterEach(async () => {
    await closeDatabase(db);
  });

  it('IT-01, IT-02: creates active & historical inactive subscriptions and validates inactivate transitions', async () => {
    const app = createApp({ db, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const netflix = services.find((item) => item.name === 'Netflix')!;
    const today = getTodayCalendarDate();
    const tomorrow = tomorrowFrom(today);
    const activeRes = await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({
      streamingServiceId: netflix.id, startDate: '2026-03-01', renewalPeriod: 'monthly', price: 55.9, notes: 'Standard',
    });
    expect(activeRes.status).toBe(201);
    expect(activeRes.body.subscription).toMatchObject({ status: 'active', startDate: '2026-03-01', endDate: null, price: 55.9, currency: 'BRL' });
    expect((await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: netflix.id, startDate: tomorrow, renewalPeriod: 'monthly' })).status).toBe(400);
    expect((await request(app).patch(`/api/subscriptions/${activeRes.body.subscription.id}/inactivate`).set('Cookie', admin.cookie).send({ endDate: '2026-02-01' })).status).toBe(400);
    expect((await request(app).patch(`/api/subscriptions/${activeRes.body.subscription.id}/inactivate`).set('Cookie', admin.cookie).send({})).status).toBe(400);
    const inactiveRes = await request(app).patch(`/api/subscriptions/${activeRes.body.subscription.id}/inactivate`).set('Cookie', admin.cookie).send({ endDate: today });
    expect(inactiveRes.status).toBe(200);
    expect(inactiveRes.body.subscription).toMatchObject({ status: 'inactive', endDate: today });
    expect((await request(app).patch(`/api/subscriptions/${activeRes.body.subscription.id}/inactivate`).set('Cookie', admin.cookie).send({ endDate: today })).status).toBe(409);
  });

  it('IT-03, IT-04: blocks duplicate active, allows re-subscription & history, edits fields, and deletes entries', async () => {
    const app = createApp({ db, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const maxSvc = services.find((item) => item.name === 'Max')!;
    const past = await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({
      streamingServiceId: maxSvc.id, startDate: '2024-01-10', endDate: '2024-08-15', renewalPeriod: 'monthly',
    });
    expect(past.status).toBe(201);
    expect(past.body.subscription.status).toBe('inactive');
    expect((await request(app).patch(`/api/subscriptions/${past.body.subscription.id}?lang=en`).set('Cookie', admin.cookie).send({ endDate: null })).status).toBe(400);
    const active = await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({
      streamingServiceId: maxSvc.id, startDate: '2026-01-10', renewalPeriod: 'monthly', price: 39.9, notes: 'Duo',
    });
    expect(active.status).toBe(201);
    const dupRes = await request(app).post('/api/subscriptions?lang=pt-BR').set('Cookie', admin.cookie).send({
      streamingServiceId: maxSvc.id, startDate: '2026-02-01', renewalPeriod: 'yearly',
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.message).toContain('assinatura ativa');
    const edited = await request(app).patch(`/api/subscriptions/${active.body.subscription.id}`).set('Cookie', admin.cookie).send({
      renewalPeriod: 'yearly', price: 240, notes: '',
    });
    expect(edited.status).toBe(200);
    expect(edited.body.subscription).toMatchObject({ renewalPeriod: 'yearly', price: 240, notes: null });
    expect((await request(app).delete(`/api/subscriptions/${past.body.subscription.id}`).set('Cookie', admin.cookie)).status).toBe(204);
    expect((await request(app).delete(`/api/subscriptions/${past.body.subscription.id}`).set('Cookie', admin.cookie)).status).toBe(404);
  });
});
