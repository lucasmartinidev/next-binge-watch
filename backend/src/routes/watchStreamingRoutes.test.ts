import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase } from '../data/testDatabase';
import { signInAsAdmin } from './routeTestAuth';

function makeMockFetch() {
  return vi.fn(async (input: string | URL) => {
    const url = String(input);
    if (url.includes('/shows/169?')) {
      return new Response(JSON.stringify({ id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/s/169', genres: ['Drama'], rating: { average: 9.2 }, _embedded: { cast: [], episodes: [{ id: 101, name: 'Pilot', season: 1, number: 1 }] } }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (url.includes('/shows/169/akas') || url.includes('/shows/169/crew')) {
      return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

describe('Watch Streamings HTTP Integration (IT-01 to IT-04)', () => {
  let db: DatabaseClient;

  beforeEach(async () => { db = await openTestDatabase(); });
  afterEach(async () => { await closeDatabase(db); });

  it('IT-01: supports optional/atomic PUT /api/series/:id/lists with rollback on invalid watchStreaming', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const { cookie } = await signInAsAdmin(app);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const netflixId = services.find((s) => s.name === 'Netflix')!.id;
    const badAtomic = await request(app).put('/api/series/169/lists').set('Cookie', cookie).send({
      primaryStatus: 'want_to_watch', customListIds: [],
      watchStreaming: { streamingServiceId: netflixId, watchStatus: 'want_to_watch', finishedAt: '2026-01-01' },
    });
    expect(badAtomic.status).toBe(400);
    expect((await request(app).get('/api/watchlist').set('Cookie', cookie)).body.items).toEqual([]);
    const okAtomic = await request(app).put('/api/series/169/lists').set('Cookie', cookie).send({
      primaryStatus: 'want_to_watch', customListIds: [],
      watchStreaming: { streamingServiceId: netflixId, watchStatus: 'want_to_watch', startedAt: '2027-01-15' },
    });
    expect(okAtomic.status).toBe(200);
    expect(okAtomic.body.watchStreamings).toHaveLength(1);
    const clearFail = await request(app).put('/api/series/169/lists').set('Cookie', cookie).send({
      primaryStatus: null, customListIds: [],
      watchStreaming: { streamingServiceId: netflixId, watchStatus: 'watching', startedAt: '2026-01-01' },
    });
    expect(clearFail.status).toBe(400);
  });

  it('IT-02, IT-03: enforces status-date rules in en/pt-BR and orders watching -> want_to_watch -> watched', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const { cookie } = await signInAsAdmin(app);
    await request(app).put('/api/series/169/lists').set('Cookie', cookie).send({ primaryStatus: 'watching', customListIds: [] });
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const netflixId = services.find((s) => s.name === 'Netflix')!.id;
    const maxId = services.find((s) => s.name === 'Max')!.id;
    const badPt = await request(app).post('/api/series/169/watch-streamings?lang=pt-BR').set('Cookie', cookie).send({
      streamingServiceId: netflixId, watchStatus: 'watching', startedAt: '2026-01-01', finishedAt: '2026-02-01',
    });
    expect(badPt.status).toBe(400);
    expect(badPt.body.error.message).toContain('Assistida');
    const watched = await request(app).post('/api/series/169/watch-streamings').set('Cookie', cookie).send({
      streamingServiceId: maxId, watchStatus: 'watched', startedAt: '2023-01-10', finishedAt: '2023-02-05',
    });
    expect(watched.status).toBe(201);
    const watching = await request(app).post('/api/series/169/watch-streamings').set('Cookie', cookie).send({
      streamingServiceId: netflixId, watchStatus: 'watching', startedAt: '2026-12-01',
    });
    expect(watching.status).toBe(201);
    const listRes = await request(app).get('/api/series/169/watch-streamings').set('Cookie', cookie);
    expect(listRes.body.entries.map((e: { service: { name: string } }) => e.service.name)).toEqual(['Netflix', 'Max']);
    const profileRes = await request(app).get('/api/series/169').set('Cookie', cookie);
    expect(profileRes.body.watchStreamings.map((e: { service: { name: string } }) => e.service.name)).toEqual(['Netflix', 'Max']);
  });

  it('IT-04: batch-hydrates watchlist/list detail, preserves custom-list removal, and cascades full watchlist delete', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const { cookie } = await signInAsAdmin(app);
    const services = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
    const netflixId = services.find((s) => s.name === 'Netflix')!.id;
    const customList = (await request(app).post('/api/lists').set('Cookie', cookie).send({ name: 'Favorites', entityType: 'series', icon: 'star', color: 'cyan' })).body;
    await request(app).put('/api/series/169/lists').set('Cookie', cookie).send({
      primaryStatus: 'watching', customListIds: [customList.id],
      watchStreaming: { streamingServiceId: netflixId, watchStatus: 'watching', startedAt: '2026-12-01' },
    });
    expect((await request(app).get('/api/watchlist').set('Cookie', cookie)).body.items[0].watchStreamings).toHaveLength(1);
    expect((await request(app).get(`/api/lists/${customList.id}`).set('Cookie', cookie)).body.items[0].watchStreamings).toHaveLength(1);
    await request(app).delete(`/api/lists/${customList.id}/items/169`).set('Cookie', cookie);
    expect((await request(app).get('/api/series/169/watch-streamings').set('Cookie', cookie)).body.entries).toHaveLength(1);
    await request(app).delete('/api/watchlist/169').set('Cookie', cookie);
    expect((await request(app).get('/api/series/169/watch-streamings').set('Cookie', cookie)).body.entries).toEqual([]);
  });
});
