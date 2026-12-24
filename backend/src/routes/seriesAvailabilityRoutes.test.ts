import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase } from '../data/testDatabase';
import { signInAsAdmin } from './routeTestAuth';

function makeMockFetch(): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('/shows/999999')) return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } });
    if (url.includes('/crew') || url.includes('/akas')) return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    const show = { id: 169, url: 'https://www.tvmaze.com/shows/169/breaking-bad', name: 'Breaking Bad', status: 'Ended', genres: ['Drama'], premiered: '2008-01-20', ended: '2013-09-29', _embedded: { episodes: [], cast: [] } };
    return new Response(JSON.stringify(show), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
}

async function getServices(app: ReturnType<typeof createApp>) {
  const list = (await request(app).get('/api/streaming-services')).body.services as Array<{ id: string; name: string }>;
  const byName = (name: string) => list.find((item) => item.name === name)!.id;
  return { netflixId: byName('Netflix'), primeId: byName('Prime Video'), maxId: byName('Max') };
}

describe('Series Availability Public & Create Routes (IT-01 to IT-03)', () => {
  let db: DatabaseClient;

  beforeEach(async () => {
    db = await openTestDatabase();
  });

  afterEach(async () => {
    await closeDatabase(db);
  });

  it('IT-01: returns ordered public availability, contributor username, and anonymous flags', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const { netflixId, primeId, maxId } = await getServices(app);
    await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: maxId, availableFrom: '2020-01-01', availableTo: '2021-01-01' });
    await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: primeId, availableFrom: '2099-01-01', availableTo: '2099-12-31' });
    await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, availableFrom: '2024-01-01' });
    await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: maxId, countryCode: 'US', availableFrom: '2025-01-01' });
    const brOnly = await request(app).get('/api/series/169/streaming-availability?country=BR');
    expect(brOnly.status).toBe(200);
    expect(brOnly.body.entries.map((entry: { service: { name: string }; availabilityStatus: string }) => `${entry.service.name}:${entry.availabilityStatus}`)).toEqual(['Netflix:current', 'Prime Video:upcoming', 'Max:past']);
    expect(brOnly.body.entries[0]).toMatchObject({ createdByUsername: expect.any(String), isSubscribed: false, canManage: false });
    const profileRes = await request(app).get('/api/series/169');
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.streamingAvailability).toHaveLength(4);
    expect((await request(app).get('/api/series/169/streaming-availability?country=US')).body.entries).toHaveLength(1);
  });

  it('IT-02: defaults countryCode to BR, allows future dates, and validates show + payload errors', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const { netflixId, primeId, maxId } = await getServices(app);
    const created = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId });
    expect(created.status).toBe(201);
    expect(created.body.entry).toMatchObject({ countryCode: 'BR', availableFrom: null, availableTo: null, availabilityStatus: 'current', canManage: true });
    const upcoming = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: primeId, availableFrom: '2099-02-01', availableTo: '2099-10-01' });
    expect(upcoming.status).toBe(201);
    expect(upcoming.body.entry.availabilityStatus).toBe('upcoming');
    const missingShow = await request(app).post('/api/series/999999/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: maxId });
    expect(missingShow.status).toBe(404);
    expect(missingShow.body.error.code).toBe('NOT_FOUND');
    const badCountry = await request(app).post('/api/series/169/streaming-availability?lang=pt-BR').set('Cookie', admin.cookie).send({ streamingServiceId: maxId, countryCode: 'BRA' });
    expect(badCountry.status).toBe(400);
    expect(badCountry.body.error.message).toContain('sigla ISO');
    const badDates = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: maxId, availableFrom: '2026-06-01', availableTo: '2026-05-01' });
    expect(badDates.status).toBe(400);
    expect(badDates.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('IT-03: enforces unique open-ended catalog entries and allows creating a new period once closed', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const { netflixId } = await getServices(app);
    const first = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, countryCode: 'BR' });
    expect(first.status).toBe(201);
    const dup = await request(app).post('/api/series/169/streaming-availability?lang=pt-BR').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, countryCode: 'BR', availableFrom: '2026-01-01' });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('CONFLICT');
    expect(dup.body.error.message).toContain('disponibilidade em aberto');
    const closed = await request(app).patch(`/api/series/169/streaming-availability/${first.body.entry.id}`).set('Cookie', admin.cookie).send({ availableTo: '2026-06-30' });
    expect(closed.status).toBe(200);
    const reopened = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({ streamingServiceId: netflixId, countryCode: 'BR', availableFrom: '2026-07-01' });
    expect(reopened.status).toBe(201);
  });

  it('IT-02/IT-03: persists language metadata, rejects subtitledOnly conflict, and invalidates Layer 2 series cache', async () => {
    const app = createApp({ db, fetchFn: makeMockFetch(), auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const { netflixId, primeId } = await getServices(app);
    const created = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({
      streamingServiceId: netflixId, countryCode: 'BR', dubbedLanguages: ['pt-BR', 'pt-BR'], subtitleLanguages: ['pt-BR', 'en'], subtitledOnly: false,
    });
    expect(created.status).toBe(201);
    expect(created.body.entry).toMatchObject({ dubbedLanguages: ['pt-BR'], subtitleLanguages: ['pt-BR', 'en'], subtitledOnly: false });
    const legacy = await request(app).post('/api/series/169/streaming-availability').set('Cookie', admin.cookie).send({
      streamingServiceId: primeId, countryCode: 'BR',
    });
    expect(legacy.body.entry).toMatchObject({ dubbedLanguages: [], subtitleLanguages: [], subtitledOnly: false });
    const conflict = await request(app).patch(`/api/series/169/streaming-availability/${created.body.entry.id}?lang=pt-BR`).set('Cookie', admin.cookie).send({
      subtitledOnly: true,
    });
    expect(conflict.status).toBe(400);
    expect(conflict.body.error.message).toContain('apenas legendado');
    const cachedBefore = await request(app).get('/api/series/169').set('Cookie', admin.cookie);
    expect(cachedBefore.status).toBe(200);
    const updated = await request(app).patch(`/api/series/169/streaming-availability/${created.body.entry.id}`).set('Cookie', admin.cookie).send({
      subtitledOnly: true, dubbedLanguages: [], subtitleLanguages: ['pt-BR', 'en'],
    });
    expect(updated.status).toBe(200);
    const afterUpdate = await request(app).get('/api/series/169').set('Cookie', admin.cookie);
    const netflixEntry = afterUpdate.body.streamingAvailability.find((e: { id: string }) => e.id === created.body.entry.id);
    expect(netflixEntry).toMatchObject({ subtitledOnly: true, dubbedLanguages: [], subtitleLanguages: ['pt-BR', 'en'] });
  });
});
