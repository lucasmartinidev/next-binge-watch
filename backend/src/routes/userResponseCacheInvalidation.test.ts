import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase, resetTestDatabase } from '../data/testDatabase';
import { signInAs, signInAsAdmin } from './routeTestAuth';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function makeMockFetch() {
  const show = (id: number, name: string) => ({
    id, name, url: `https://tvmaze.com/shows/${id}`, genres: ['Drama'],
    _embedded: { episodes: [{ id: id * 10 + 1, name: 'E1', season: 1, number: 1 }, { id: id * 10 + 2, name: 'E2', season: 1, number: 2 }], cast: [] },
  });
  return vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.includes('/search/shows') && url.includes('breaking')) return jsonRes([{ score: 1, show: show(169, 'Breaking Bad') }]);
    if (url.includes('/search/shows') && url.includes('office')) return jsonRes([{ score: 1, show: show(526, 'The Office') }]);
    if (url.includes('/search/people') && url.includes('bryan')) return jsonRes([{ score: 1, person: { id: 10, name: 'Bryan', url: 'https://tvmaze.com/people/10' } }]);
    if (url.includes('/shows/169?')) return jsonRes(show(169, 'Breaking Bad'));
    if (url.includes('/shows/526?')) return jsonRes(show(526, 'The Office'));
    if (url.includes('/crew') || url.includes('/akas')) return jsonRes([]);
    if (url.includes('/people/10/castcredits')) return jsonRes([{ _embedded: { show: show(169, 'Breaking Bad'), character: { id: 1, name: 'Walt' } } }]);
    if (url.includes('/people/20/castcredits')) return jsonRes([{ _embedded: { show: show(526, 'The Office'), character: { id: 2, name: 'Michael' } } }]);
    if (url.includes('/people/10/crewcredits') || url.includes('/people/20/crewcredits')) return jsonRes([]);
    if (url.includes('/people/10')) return jsonRes({ id: 10, name: 'Bryan', url: 'https://tvmaze.com/people/10' });
    if (url.includes('/people/20')) return jsonRes({ id: 20, name: 'Steve', url: 'https://tvmaze.com/people/20' });
    return jsonRes({}, 404);
  });
}

async function createUser(app: Express, adminCookie: string, username: string) {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('Pass1234!', clientSalt);
  const res = await request(app).post('/api/users').set('Cookie', adminCookie).send({
    username, email: `${username}@example.com`, role: 'USER', clientSalt, passwordHash,
  });
  return { id: res.body.user.id as string, cookie: (await signInAs(app, username, 'Pass1234!')).cookie };
}

describe('User Response Cache Invalidation (IT-03, IT-04)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await openTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase(db);
  });

  afterAll(async () => {
    await closeDatabase(db);
  });

  it('IT-03: surgically invalidates only affected Series/Search/Person caches on watchlist, episodes, watch streamings, and lists', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch() as unknown as typeof fetch, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    await request(app).get('/api/search?q=breaking&type=series').set('Cookie', admin.cookie);
    await request(app).get('/api/search?q=office&type=series').set('Cookie', admin.cookie);
    await request(app).get('/api/series/169').set('Cookie', admin.cookie);
    await request(app).get('/api/people/10').set('Cookie', admin.cookie);
    await request(app).get('/api/people/20').set('Cookie', admin.cookie);

    await request(app).post('/api/watchlist').set('Cookie', admin.cookie).send({ seriesId: 169, status: 'watching' });
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/search?q=breaking&type=series').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/people/10').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/search?q=office&type=series').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');
    expect((await request(app).get('/api/people/20').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');

    await request(app).put('/api/watchlist/169/episodes/1691').set('Cookie', admin.cookie).send({ watched: true });
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/search?q=breaking&type=series').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');

    await request(app).put('/api/watchlist/169/episodes/1692').set('Cookie', admin.cookie).send({ watched: true });
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/search?q=breaking&type=series').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/people/10').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/search?q=office&type=series').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');

    await request(app).get('/api/search?q=bryan&type=person').set('Cookie', admin.cookie);
    expect((await request(app).get('/api/search?q=bryan&type=person').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');
    const personList = await request(app).post('/api/lists').set('Cookie', admin.cookie).send({ name: 'Actors', entityType: 'person', icon: 'star', color: 'cyan' });
    await request(app).put('/api/people/10/lists').set('Cookie', admin.cookie).send({ customListIds: [personList.body.id] });
    expect((await request(app).get('/api/people/10').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/search?q=bryan&type=person').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/search?q=office&type=series').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');

    const svcRes = await request(app).get('/api/streaming-services');
    const netflixId = svcRes.body.services.find((s: { name: string }) => s.name === 'Netflix').id as string;
    await request(app).post('/api/series/169/watch-streamings').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, watchStatus: 'watching', startedAt: '2026-01-10' });
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/people/10').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');

    const customList = await request(app).post('/api/lists').set('Cookie', admin.cookie).send({ name: 'Favs', entityType: 'series', icon: 'star', color: 'cyan' });
    await request(app).patch(`/api/lists/${customList.body.id}`).set('Cookie', admin.cookie).send({ name: 'Top Favs' });
    expect((await request(app).get('/api/search?q=office&type=series').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/people/20').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');

    await request(app).patch(`/api/lists/${personList.body.id}`).set('Cookie', admin.cookie).send({ name: 'Top Actors', color: 'pink' });
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    await request(app).delete(`/api/lists/${personList.body.id}`).set('Cookie', admin.cookie);
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
  });

  it('IT-04: invalidates across users for availability, catalog updates, subscriptions, role change, and user deletion', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch() as unknown as typeof fetch, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const contrib = await createUser(app, admin.cookie, 'avail-contrib');
    const netflixId = (await request(app).get('/api/streaming-services')).body.services.find((s: { name: string }) => s.name === 'Netflix').id as string;

    await request(app).get('/api/series/169').set('Cookie', admin.cookie);
    await request(app).post('/api/subscriptions').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, startDate: '2026-01-01', renewalPeriod: 'monthly' });
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');

    await request(app).post('/api/series/169/streaming-availability').set('Cookie', contrib.cookie).send({ streamingServiceId: netflixId });
    const afterAvail = await request(app).get('/api/series/169').set('Cookie', admin.cookie);
    expect(afterAvail.headers['x-cache']).toBe('HIT-CATALOG');
    expect(afterAvail.body.streamingAvailability[0].isSubscribed).toBe(true);

    await request(app).patch(`/api/admin/streaming-services/${netflixId}`).set('Cookie', admin.cookie).send({ name: 'Netflix BR' });
    expect((await request(app).get('/api/series/169').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');

    await request(app).get('/api/series/169').set('Cookie', contrib.cookie);
    expect((await request(app).get('/api/series/169').set('Cookie', contrib.cookie)).headers['x-cache']).toBe('HIT-USER');
    await request(app).patch(`/api/users/${contrib.id}`).set('Cookie', admin.cookie).send({ role: 'ADMIN' });
    expect((await request(app).get('/api/series/169').set('Cookie', contrib.cookie)).headers['x-cache']).toBe('HIT-CATALOG');

    await request(app).delete(`/api/users/${contrib.id}`).set('Cookie', admin.cookie);
    const afterDelete = await request(app).get('/api/series/169').set('Cookie', admin.cookie);
    expect(afterDelete.headers['x-cache']).toBe('HIT-CATALOG');
    expect(afterDelete.body.streamingAvailability[0].submittedByUsername ?? null).toBeNull();
  });
});
