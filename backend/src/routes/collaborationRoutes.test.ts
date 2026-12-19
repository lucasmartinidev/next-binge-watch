import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { loadTvmazeCacheConfig } from '../config/tvmazeCacheConfig';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase, resetTestDatabase } from '../data/testDatabase';
import { signInAs, signInAsAdmin } from './routeTestAuth';

async function createUserAndSignIn(app: Express, adminCookie: string, username: string, email: string) {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('Password123', clientSalt);
  const created = await request(app).post('/api/users').set('Cookie', adminCookie).send({
    username, email, role: 'USER', clientSalt, passwordHash,
  });
  expect(created.status).toBe(201);
  return signInAs(app, username, 'Password123');
}

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function makeMockFetch(options: { failPerson2Cast?: boolean; failAllCredits?: boolean } = {}) {
  const showFull = { id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/s/169', premiered: '2008-01-20', genres: ['Drama'], rating: { average: 9.3 } };
  const showPartial = { id: 618, name: 'Better Call Saul', url: 'https://tvmaze.com/s/618', premiered: '2015-02-08', genres: ['Drama'], rating: { average: 8.8 } };
  return vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.includes('/search/people')) {
      return jsonRes([
        { score: 9, person: { id: 1, name: 'Bryan Cranston', country: { name: 'United States' }, url: 'https://tvmaze.com/p/1', image: { medium: 'https://img/1.jpg' } } },
        { score: 5, person: { id: 2, name: 'Aaron Paul', country: null, url: 'https://tvmaze.com/p/2' } },
      ]);
    }
    if (url.endsWith('/people/1')) return jsonRes({ id: 1, name: 'Bryan Cranston', country: { name: 'United States' }, url: 'https://tvmaze.com/p/1' });
    if (url.endsWith('/people/2')) return jsonRes({ id: 2, name: 'Aaron Paul', country: { name: 'United States' }, url: 'https://tvmaze.com/p/2' });
    if (url.endsWith('/people/3')) return jsonRes({ id: 3, name: 'Vince Gilligan', country: { name: 'United States' }, url: 'https://tvmaze.com/p/3' });
    if (/\/people\/[4-8]$/.test(url)) {
      const id = Number(url.split('/').pop());
      return jsonRes({ id, name: `Person ${id}`, country: { name: 'United States' }, url: `https://tvmaze.com/p/${id}` });
    }
    if (url.endsWith('/people/999')) return jsonRes({}, 404);
    if (options.failAllCredits && (url.includes('/castcredits') || url.includes('/crewcredits'))) return jsonRes({}, 500);
    if (options.failPerson2Cast && url.includes('/people/2/castcredits')) return jsonRes({}, 500);
    if (url.includes('/people/1/castcredits')) return jsonRes([{ _embedded: { show: showFull, character: { id: 1, name: 'Walter White' } } }]);
    if (url.includes('/people/2/castcredits')) return jsonRes([{ _embedded: { show: showFull, character: { id: 2, name: 'Jesse Pinkman' } } }, { _embedded: { show: showPartial, character: { id: 2, name: 'Jesse Pinkman' } } }]);
    if (url.includes('/people/3/crewcredits')) return jsonRes([{ type: 'Creator', _embedded: { show: showFull } }, { type: 'Creator', _embedded: { show: showPartial } }]);
    if (url.includes('/castcredits') || url.includes('/crewcredits')) return jsonRes([]);
    if (url.includes('/shows/169?')) return jsonRes({ ...showFull, _embedded: { cast: [], episodes: [] } });
    if (url.includes('/shows/169/akas') || url.includes('/shows/169/crew')) return jsonRes([]);
    return jsonRes({}, 404);
  }) as unknown as typeof fetch;
}

describe('Collaborations HTTP integration (IT-01 to IT-05)', () => {
  let db: DatabaseClient;

  beforeEach(async () => {
    db = await openTestDatabase();
  });

  afterEach(async () => {
    await closeDatabase(db);
  });

  it('IT-01, IT-02: protects /api/collaborations/people, validates params, and isolates custom_list_people tags per user', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    expect((await request(app).get('/api/collaborations/people?q=bryan')).status).toBe(401);
    const admin = await signInAsAdmin(app);
    expect((await request(app).get('/api/collaborations/people?q=').set('Cookie', admin.cookie)).status).toBe(400);
    expect((await request(app).get('/api/collaborations/people?q=bryan&limit=11').set('Cookie', admin.cookie)).status).toBe(400);

    const userB = await createUserAndSignIn(app, admin.cookie, 'user-b', 'userb@example.com');
    const adminList = (await request(app).post('/api/lists').set('Cookie', admin.cookie).send({ name: 'Admin Legends', entityType: 'person', icon: 'star', color: 'amber' })).body;
    await request(app).put('/api/people/1/lists').set('Cookie', admin.cookie).send({ customListIds: [adminList.id] });

    const adminRes = await request(app).get('/api/collaborations/people?q=bryan').set('Cookie', admin.cookie);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.items[0].lists.map((l: { name: string }) => l.name)).toEqual(['Admin Legends']);

    const userBRes = await request(app).get('/api/collaborations/people?q=bryan').set('Cookie', userB.cookie);
    expect(userBRes.status).toBe(200);
    expect(userBRes.body.items[0].lists).toEqual([]);
  });

  it('IT-03, IT-04: validates /api/collaborations/search, ranks full+partial matches, and isolates Series list badges', async () => {
    const app = createApp({
      db,
      fetchFn: makeMockFetch(),
      tvmazeCache: { ...loadTvmazeCacheConfig(), rateLimitMax: 200 },
      auth: { bcryptRounds: 4 },
    });
    expect((await request(app).post('/api/collaborations/search').send({ personIds: [1, 2] })).status).toBe(401);
    const admin = await signInAsAdmin(app);
    expect((await request(app).post('/api/collaborations/search?lang=pt-BR').set('Cookie', admin.cookie).send({ personIds: [1] })).status).toBe(400);
    const overLimitEn = await request(app).post('/api/collaborations/search?lang=en').set('Cookie', admin.cookie).send({ personIds: [1, 2, 3, 4, 5, 6, 7, 8, 9] });
    expect(overLimitEn.status).toBe(400);
    expect(overLimitEn.body.error.message).toContain('8');
    const overLimitPt = await request(app).post('/api/collaborations/search?lang=pt-BR').set('Cookie', admin.cookie).send({ personIds: [1, 2, 3, 4, 5, 6, 7, 8, 9] });
    expect(overLimitPt.status).toBe(400);
    expect(overLimitPt.body.error.message).toContain('8');
    expect((await request(app).post('/api/collaborations/search').set('Cookie', admin.cookie).send({ personIds: [1, 1] })).status).toBe(400);
    expect((await request(app).post('/api/collaborations/search').set('Cookie', admin.cookie).send({ personIds: [1, 999] })).status).toBe(404);
    const eightPeopleRes = await request(app).post('/api/collaborations/search?lang=en').set('Cookie', admin.cookie).send({ personIds: [1, 2, 3, 4, 5, 6, 7, 8] });
    expect(eightPeopleRes.status).toBe(200);
    expect(eightPeopleRes.body.selectedPeople).toHaveLength(8);

    const viewerTwo = await createUserAndSignIn(app, admin.cookie, 'viewer-two', 'viewer2@example.com');
    const customSeriesList = (await request(app).post('/api/lists').set('Cookie', admin.cookie).send({ name: 'Peak TV', entityType: 'series', icon: 'flame', color: 'cyan' })).body;
    await request(app).put('/api/series/169/lists').set('Cookie', admin.cookie).send({ primaryStatus: 'watched', customListIds: [customSeriesList.id] });

    const adminSearch = await request(app).post('/api/collaborations/search?lang=en').set('Cookie', admin.cookie).send({ personIds: [1, 2, 3] });
    expect(adminSearch.status).toBe(200);
    expect(adminSearch.body.total).toBe(2);
    expect(adminSearch.body.items[0]).toMatchObject({ seriesId: 169, matchCount: 3, isFullMatch: true });
    expect(adminSearch.body.items[0].lists.map((l: { name: string }) => l.name)).toEqual(['Watched', 'Peak TV']);
    expect(adminSearch.body.items[1]).toMatchObject({ seriesId: 618, matchCount: 2, isFullMatch: false, lists: [] });

    const viewerTwoSearch = await request(app).post('/api/collaborations/search').set('Cookie', viewerTwo.cookie).send({ personIds: [1, 2, 3] });
    expect(viewerTwoSearch.status).toBe(200);
    expect(viewerTwoSearch.body.items[0].lists).toEqual([]);
  });

  it('IT-05: handles partial upstream credit failure with partialData=true and total credit failure with 502', async () => {
    const partialApp = createApp({ db, fetchFn: makeMockFetch({ failPerson2Cast: true }), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(partialApp);
    const partialRes = await request(partialApp).post('/api/collaborations/search').set('Cookie', admin.cookie).send({ personIds: [1, 2, 3] });
    expect(partialRes.status).toBe(200);
    expect(partialRes.body.partialData).toBe(true);
    expect(partialRes.body.failedPersonIds).toEqual([2]);

    await resetTestDatabase(db);
    const downApp = createApp({ db, fetchFn: makeMockFetch({ failAllCredits: true }), auth: { bcryptRounds: 4 } });
    const downAdmin = await signInAsAdmin(downApp);
    const downRes = await request(downApp).post('/api/collaborations/search').set('Cookie', downAdmin.cookie).send({ personIds: [1, 2] });
    expect(downRes.status).toBe(502);
  });
});
