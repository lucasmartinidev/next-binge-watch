import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase } from '../data/testDatabase';
import { getTodayCalendarDate } from '../services/calendarDate';
import { signInAs, signInAsAdmin } from './routeTestAuth';

function makeMockFetch() {
  return vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.includes('/shows/169?')) {
      return new Response(JSON.stringify({ id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/s/169', genres: ['Drama'], rating: { average: 9.2 }, _embedded: { cast: [], episodes: [] } }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url.includes('/shows/169/akas') || url.includes('/shows/169/crew')) {
      return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

async function createSecondUserCookie(app: ReturnType<typeof createApp>, adminCookie: string): Promise<string> {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('userb-pass-123', clientSalt);
  await request(app).post('/api/users').set('Cookie', adminCookie).send({
    username: 'ws-user-b', email: 'ws-user-b@example.com', role: 'USER', clientSalt, passwordHash,
  });
  return (await signInAs(app, 'ws-user-b', 'userb-pass-123')).cookie;
}

describe('Watch Streamings Subscriptions, Resilience & Isolation (IT-05 to IT-07)', () => {
  let db: DatabaseClient;

  beforeEach(async () => { db = await openTestDatabase(); });
  afterEach(async () => { await closeDatabase(db); });

  it('IT-05: derives isSubscribed live from Delivery 2 active vs inactive subscriptions', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const { cookie } = await signInAsAdmin(app);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const netflixId = services.find((s) => s.name === 'Netflix')!.id;
    const subId = (await request(app).post('/api/subscriptions').set('Cookie', cookie).send({ streamingServiceId: netflixId, startDate: '2026-01-01', renewalPeriod: 'monthly' })).body.subscription.id as string;
    await request(app).put('/api/series/169/lists').set('Cookie', cookie).send({
      primaryStatus: 'watching', customListIds: [],
      watchStreaming: { streamingServiceId: netflixId, watchStatus: 'watching', startedAt: '2026-01-10' },
    });
    expect((await request(app).get('/api/series/169/watch-streamings').set('Cookie', cookie)).body.entries[0].isSubscribed).toBe(true);
    await request(app).patch(`/api/subscriptions/${subId}/inactivate`).set('Cookie', cookie).send({ endDate: getTodayCalendarDate() });
    expect((await request(app).get('/api/series/169/watch-streamings').set('Cookie', cookie)).body.entries[0].isSubscribed).toBe(false);
  });

  it('IT-06, IT-07: handles admin service deactivation, 409 ON DELETE RESTRICT, and multi-user isolation', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    expect((await request(app).get('/api/series/169/watch-streamings')).status).toBe(401);
    expect((await request(app).get('/api/series/169')).body.watchStreamings).toEqual([]);
    const admin = await signInAsAdmin(app);
    const userBCookie = await createSecondUserCookie(app, admin.cookie);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const disneyId = services.find((s) => s.name === 'Disney+')!.id;
    const saveRes = await request(app).put('/api/series/169/lists').set('Cookie', admin.cookie).send({
      primaryStatus: 'watching', customListIds: [],
      watchStreaming: { streamingServiceId: disneyId, watchStatus: 'watching', startedAt: '2026-01-10' },
    });
    const entryId = saveRes.body.watchStreamings[0].id as string;
    await request(app).patch(`/api/admin/streaming-services/${disneyId}`).set('Cookie', admin.cookie).send({ isActive: false });
    expect((await request(app).delete(`/api/admin/streaming-services/${disneyId}`).set('Cookie', admin.cookie)).status).toBe(409);
    expect((await request(app).patch(`/api/series/169/watch-streamings/${entryId}`).set('Cookie', admin.cookie).send({ watchStatus: 'watched', finishedAt: '2026-02-01' })).status).toBe(200);
    expect((await request(app).patch(`/api/series/169/watch-streamings/${entryId}`).set('Cookie', userBCookie).send({ startedAt: '2026-01-15' })).status).toBe(404);
    expect((await request(app).delete(`/api/series/169/watch-streamings/${entryId}`).set('Cookie', userBCookie)).status).toBe(404);
    expect((await request(app).delete(`/api/series/169/watch-streamings/${entryId}`).set('Cookie', admin.cookie)).status).toBe(204);
  });
});
