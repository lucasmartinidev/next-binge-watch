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
  const bryan = { id: 14245, name: 'Bryan Cranston', url: 'https://tvmaze.com/people/14245', image: null };
  const vince = { id: 29873, name: 'Vince Gilligan', url: 'https://tvmaze.com/people/29873', image: null };
  const show = {
    id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/shows/169', genres: ['Drama'],
    _embedded: { episodes: [{ id: 1691, name: 'Pilot', season: 1, number: 1 }], cast: [{ person: bryan, character: { id: 1, name: 'Walter White' } }] },
  };
  return vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.includes('/shows/169/crew')) return jsonRes([{ type: 'Creator', person: vince }]);
    if (url.includes('/shows/169/akas')) return jsonRes([]);
    if (url.includes('/shows/169?')) return jsonRes(show);
    if (url.includes('/people/14245')) return jsonRes(bryan);
    if (url.includes('/people/29873')) return jsonRes(vince);
    return jsonRes({}, 404);
  });
}

async function createUser(app: Express, adminCookie: string, username: string) {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('Pass1234!', clientSalt);
  await request(app).post('/api/users').set('Cookie', adminCookie).send({
    username, email: `${username}@example.com`, role: 'USER', clientSalt, passwordHash,
  });
  return (await signInAs(app, username, 'Pass1234!')).cookie;
}

describe('Series cast & crew person list badges (IT-01, IT-02, IT-03)', () => {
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

  it('IT-01/02/03: hydrates lists deterministically, isolates users, and invalidates series cache on person list changes', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch() as unknown as typeof fetch, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const otherCookie = await createUser(app, admin.cookie, 'badges-other');

    const humor = await request(app).post('/api/lists').set('Cookie', admin.cookie).send({ name: 'Humor', entityType: 'person', icon: 'star', color: 'cyan' });
    const drama = await request(app).post('/api/lists').set('Cookie', admin.cookie).send({ name: 'Drama', entityType: 'person', icon: 'heart', color: 'pink' });
    const writers = await request(app).post('/api/lists').set('Cookie', admin.cookie).send({ name: 'Writers', entityType: 'person', icon: 'film', color: 'amber' });

    await request(app).put('/api/people/14245/lists').set('Cookie', admin.cookie).send({ customListIds: [humor.body.id, drama.body.id] });
    await request(app).put('/api/people/29873/lists').set('Cookie', admin.cookie).send({ customListIds: [writers.body.id] });

    const anon = await request(app).get('/api/series/169?lang=en');
    expect(anon.body.cast[0].lists).toEqual([]);
    expect(anon.body.crew[0].lists).toEqual([]);

    const authFirst = await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie);
    expect(authFirst.body.cast[0].lists.map((l: { name: string }) => l.name)).toEqual(['Drama', 'Humor']);
    expect(authFirst.body.crew[0].lists.map((l: { name: string }) => l.name)).toEqual(['Writers']);

    const otherFirst = await request(app).get('/api/series/169?lang=en').set('Cookie', otherCookie);
    expect(otherFirst.body.cast[0].lists).toEqual([]);
    expect(otherFirst.body.crew[0].lists).toEqual([]);

    expect((await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie)).headers['x-cache']).toBe('HIT-USER');
    await request(app).patch(`/api/lists/${writers.body.id}`).set('Cookie', admin.cookie).send({ name: 'Showrunners', color: 'emerald' });
    const afterRename = await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie);
    expect(afterRename.headers['x-cache']).toBe('HIT-CATALOG');
    expect(afterRename.body.crew[0].lists[0]).toMatchObject({ name: 'Showrunners', color: 'emerald' });

    await request(app).put('/api/people/14245/lists').set('Cookie', admin.cookie).send({ customListIds: [] });
    const afterRemoval = await request(app).get('/api/series/169?lang=en').set('Cookie', admin.cookie);
    expect(afterRemoval.headers['x-cache']).toBe('HIT-CATALOG');
    expect(afterRemoval.body.cast[0].lists).toEqual([]);
    expect((await request(app).get('/api/series/169?lang=en').set('Cookie', otherCookie)).headers['x-cache']).toBe('HIT-USER');
  });
});
