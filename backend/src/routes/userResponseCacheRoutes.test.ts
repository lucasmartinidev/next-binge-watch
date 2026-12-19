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
    _embedded: { episodes: [{ id: id * 10 + 1, name: 'Pilot', season: 1, number: 1 }], cast: [] },
  });
  return vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.includes('/search/shows')) return jsonRes([{ score: 1, show: show(169, 'Breaking Bad') }]);
    if (url.includes('/shows/169/akas')) return jsonRes([{ name: 'A Química do Mal', country: { code: 'BR' } }]);
    if (url.includes('/shows/169/crew')) return jsonRes([]);
    if (url.includes('/shows/169?')) return jsonRes(show(169, 'Breaking Bad'));
    if (url.includes('/people/10/castcredits')) return jsonRes([{ _embedded: { show: show(169, 'Breaking Bad'), character: { id: 1, name: 'Walt' } } }]);
    if (url.includes('/people/10/crewcredits')) return jsonRes([]);
    if (url.includes('/people/10')) return jsonRes({ id: 10, name: 'Bryan Cranston', url: 'https://tvmaze.com/people/10' });
    return jsonRes({}, 404);
  });
}

async function createUser(app: Express, adminCookie: string, username: string) {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('Pass1234!', clientSalt);
  const res = await request(app).post('/api/users').set('Cookie', adminCookie).send({
    username, email: `${username}@example.com`, role: 'USER', clientSalt, passwordHash,
  });
  expect(res.status).toBe(201);
  return { id: res.body.user.id as string, cookie: (await signInAs(app, username, 'Pass1234!')).cookie };
}

describe('User Response Cache Routes (IT-02)', () => {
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

  it('IT-02: isolates users and locales, exposes X-Cache transitions, bypasses Layer 2 for guests, and persists across restart', async () => {
    const fetchMock = makeMockFetch();
    const app1 = createApp({ db, fetchFn: fetchMock as unknown as typeof fetch, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app1);
    const userB = await createUser(app1, admin.cookie, 'cache-user-b');
    await request(app1).post('/api/watchlist').set('Cookie', admin.cookie).send({ seriesId: 169, status: 'watching' });

    const anonFirst = await request(app1).get('/api/series/169?lang=en');
    expect(anonFirst.headers['x-cache']).toBe('MISS');
    expect(anonFirst.body.tracking.status).toBeNull();
    expect((await db.query<{ c: number }>('SELECT COUNT(*)::int AS c FROM user_series_profile_cache')).rows[0].c).toBe(0);

    const adminEnMiss = await request(app1).get('/api/series/169?lang=en').set('Cookie', admin.cookie);
    expect(adminEnMiss.headers['x-cache']).toBe('HIT-CATALOG');
    expect(adminEnMiss.body.tracking.status).toBe('watching');

    const adminEnHit = await request(app1).get('/api/series/169?lang=en').set('Cookie', admin.cookie);
    expect(adminEnHit.headers['x-cache']).toBe('HIT-USER');
    expect(adminEnHit.body.tracking.status).toBe('watching');

    const adminPtMiss = await request(app1).get('/api/series/169?lang=pt-BR').set('Cookie', admin.cookie);
    expect(adminPtMiss.headers['x-cache']).toBe('MISS');
    expect(adminPtMiss.body.localizedName).toBe('A Química do Mal');

    const userBMiss = await request(app1).get('/api/series/169?lang=en').set('Cookie', userB.cookie);
    expect(userBMiss.headers['x-cache']).toBe('HIT-CATALOG');
    expect(userBMiss.body.tracking.status).toBeNull();

    const app2 = createApp({ db, fetchFn: vi.fn().mockRejectedValue(new Error('no upstream')) as unknown as typeof fetch, auth: { bcryptRounds: 4 } });
    const afterRestart = await request(app2).get('/api/series/169?lang=en').set('Cookie', admin.cookie);
    expect(afterRestart.status).toBe(200);
    expect(afterRestart.headers['x-cache']).toBe('HIT-USER');
    expect(afterRestart.body.tracking.status).toBe('watching');
  });

  it('IT-02: invalidates cached series profile automatically on calendar_date rollover', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch() as unknown as typeof fetch, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    expect((await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie)).headers['x-cache']).toBe('MISS');
    expect((await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');
    await db.query(`UPDATE user_series_profile_cache SET calendar_date = calendar_date - INTERVAL '1 day'`);
    expect((await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-CATALOG');
    expect((await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');
  });
});
