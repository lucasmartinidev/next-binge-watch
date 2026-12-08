import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase } from '../data/testDatabase';
import { signInAs, signInAsAdmin } from './routeTestAuth';

function makeShowFetch(): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('/crew') || url.includes('/akas')) return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    const show = { id: 169, url: 'https://www.tvmaze.com/shows/169/breaking-bad', name: 'Breaking Bad', status: 'Ended', genres: ['Drama'], premiered: '2008-01-20', ended: '2013-09-29', _embedded: { episodes: [], cast: [] } };
    return new Response(JSON.stringify(show), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
}

async function createUserSession(app: ReturnType<typeof createApp>, adminCookie: string, username: string) {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('user-pass-123', clientSalt);
  const created = await request(app).post('/api/users').set('Cookie', adminCookie).send({ username, email: `${username}@example.com`, role: 'USER', clientSalt, passwordHash });
  const signedIn = await signInAs(app, username, 'user-pass-123');
  return { cookie: signedIn.cookie, userId: String(created.body.user.id) };
}

async function getServices(app: ReturnType<typeof createApp>) {
  const list = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
  const byName = (name: string) => list.find((item) => item.name === name)!.id;
  return { netflixId: byName('Netflix'), primeId: byName('Prime Video'), maxId: byName('Max') };
}

describe('Series Availability Permissions, Subscriptions & Resilience (IT-04 to IT-06)', () => {
  let db: DatabaseClient;

  beforeEach(async () => { db = await openTestDatabase(); });
  afterEach(async () => { await closeDatabase(db); });

  it('IT-04: enforces auth, creator permissions, non-creator 403, and ADMIN override', async () => {
    const app = createApp({ db, fetchFn: makeShowFetch(), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const userA = await createUserSession(app, admin.cookie, 'avail-user-a');
    const userB = await createUserSession(app, admin.cookie, 'avail-user-b');
    const { netflixId } = await getServices(app);
    expect((await request(app).post('/api/series/169/streaming-availability').send({ streamingServiceId: netflixId })).status).toBe(401);
    const created = await request(app).post('/api/series/169/streaming-availability').set('Cookie', userA.cookie).send({ streamingServiceId: netflixId });
    const entryId = created.body.entry.id as string;
    const userBView = await request(app).get('/api/series/169/streaming-availability').set('Cookie', userB.cookie);
    expect(userBView.body.entries[0].canManage).toBe(false);
    const forbiddenPatch = await request(app).patch(`/api/series/169/streaming-availability/${entryId}?lang=pt-BR`).set('Cookie', userB.cookie).send({ countryCode: 'US' });
    expect(forbiddenPatch.status).toBe(403);
    expect(forbiddenPatch.body.error.message).toContain('Apenas');
    expect((await request(app).delete(`/api/series/169/streaming-availability/${entryId}`).set('Cookie', userB.cookie)).status).toBe(403);
    expect((await request(app).patch(`/api/series/169/streaming-availability/${entryId}`).set('Cookie', userA.cookie).send({ countryCode: 'US' })).status).toBe(200);
    expect((await request(app).patch(`/api/series/169/streaming-availability/${entryId}`).set('Cookie', admin.cookie).send({ availableFrom: '2026-01-01' })).status).toBe(200);
    expect((await request(app).delete(`/api/series/169/streaming-availability/${entryId}`).set('Cookie', admin.cookie)).status).toBe(204);
  });

  it('IT-05: computes isSubscribed from active subscriptions and keeps watchStreamings independent', async () => {
    const app = createApp({ db, fetchFn: makeShowFetch(), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const { netflixId, primeId, maxId } = await getServices(app);
    await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, startDate: '2026-01-01', renewalPeriod: 'monthly' });
    await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: primeId, startDate: '2020-01-01', endDate: '2020-05-01', renewalPeriod: 'monthly' });
    const netEntry = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId });
    await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: primeId });
    const listSave = await request(app).put('/api/series/169/lists').set('Cookie', admin.cookie).send({ primaryStatus: 'watching', customListIds: [], watchStreaming: { streamingServiceId: maxId, watchStatus: 'watching', startedAt: '2026-02-01' } });
    expect(listSave.status).toBe(200);
    const profile = await request(app).get('/api/series/169').set('Cookie', admin.cookie);
    const subscribedByName = Object.fromEntries(profile.body.streamingAvailability.map((e: { service: { name: string }; isSubscribed: boolean }) => [e.service.name, e.isSubscribed]));
    expect(subscribedByName).toEqual({ Netflix: true, 'Prime Video': false });
    expect(profile.body.watchStreamings.map((e: { service: { name: string } }) => e.service.name)).toEqual(['Max']);
    await request(app).delete(`/api/series/169/streaming-availability/${netEntry.body.entry.id}`).set('Cookie', admin.cookie);
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).body.watchStreamings.map((e: { service: { name: string } }) => e.service.name)).toEqual(['Max']);
  });

  it('IT-06: preserves entries after contributor delete and blocks deleting referenced catalog service', async () => {
    const app = createApp({ db, fetchFn: makeShowFetch(), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const contrib = await createUserSession(app, admin.cookie, 'avail-contrib');
    const { netflixId } = await getServices(app);
    const created = await request(app).post('/api/series/169/streaming-availability').set('Cookie', contrib.cookie).send({ streamingServiceId: netflixId });
    expect((await request(app).delete(`/api/users/${contrib.userId}`).set('Cookie', admin.cookie)).status).toBe(204);
    const afterUserDelete = await request(app).get('/api/series/169/streaming-availability');
    expect(afterUserDelete.body.entries).toHaveLength(1);
    expect(afterUserDelete.body.entries[0].createdByUsername).toBeNull();
    expect((await request(app).patch(`/api/admin/streaming-services/${netflixId}`).set('Cookie', admin.cookie).send({ isActive: false })).status).toBe(200);
    expect((await request(app).get('/api/series/169/streaming-availability')).body.entries[0].service.isActive).toBe(false);
    const blockedCreate = await request(app).post('/api/series/169/streaming-availability?lang=pt-BR').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, countryCode: 'US' });
    expect(blockedCreate.status).toBe(400);
    expect(blockedCreate.body.error.message).toContain('ativos');
    const blockedDelete = await request(app).delete(`/api/admin/streaming-services/${netflixId}`).set('Cookie', admin.cookie);
    expect(blockedDelete.status).toBe(409);
    expect((await request(app).patch(`/api/series/169/streaming-availability/${created.body.entry.id}`).set('Cookie', admin.cookie).send({ availableTo: '2026-09-01' })).status).toBe(200);
  });
});
