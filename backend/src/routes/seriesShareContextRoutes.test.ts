import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase, resetTestDatabase } from '../data/testDatabase';
import { signInAs, signInAsAdmin } from './routeTestAuth';

async function createUserAndSignIn(app: Express, adminCookie: string, username: string) {
  const password = 'UserPass123!';
  const salt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash(password, salt);
  const res = await request(app).post('/api/users').set('Cookie', adminCookie)
    .send({ username, email: `${username}@example.com`, role: 'USER', clientSalt: salt, passwordHash });
  const { cookie } = await signInAs(app, username, password);
  return { userId: String(res.body.user.id), cookie };
}

async function befriend(app: Express, a: { cookie: string; userId: string }, b: { cookie: string; userId: string }) {
  const reqRes = await request(app).post('/api/friend-requests').set('Cookie', a.cookie).send({ targetUserId: b.userId });
  await request(app).post(`/api/friend-requests/${reqRes.body.request.id}/accept`).set('Cookie', b.cookie).expect(200);
}

const SHOW_PAYLOAD = {
  id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/shows/169', genres: ['Drama'],
  rating: { average: 9.2 }, image: { medium: 'https://img/169.jpg' },
  _embedded: {
    akas: [],
    episodes: [
      { id: 101, name: 'Pilot', season: 1, number: 1 },
      { id: 102, name: 'Cat in the Bag', season: 1, number: 2 },
      { id: 103, name: 'Seven Thirty-Seven', season: 2, number: 1 },
      { id: 104, name: 'Down', season: 2, number: 4 },
    ],
  },
};

describe('Series Share Context Routes (IT-01..IT-04)', () => {
  let db: DatabaseClient;
  let app: Express;
  const fetchSpy = vi.fn(async () => new Response(JSON.stringify(SHOW_PAYLOAD), { status: 200 }));

  beforeAll(async () => {
    db = await openTestDatabase();
    app = createApp({ db, auth: { bcryptRounds: 4, saltPepper: 'test-pepper' }, fetchFn: fetchSpy as unknown as typeof fetch });
  });

  afterAll(async () => { await closeDatabase(db); });

  it('IT-01..IT-04: rejects unauth 401, validates seriesId 400, tracks live progress across dismissal & privacy, and evaluates compatibility', async () => {
    await resetTestDatabase(db);
    expect((await request(app).get('/api/series-shares/series/169')).status).toBe(401);
    expect((await request(app).get('/api/series-shares/series/169/candidates')).status).toBe(401);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'ctx-alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'ctx-bob');
    const dora = await createUserAndSignIn(app, adminCookie, 'ctx-dora');
    await befriend(app, alice, bob);
    await befriend(app, alice, dora);
    await request(app).get('/api/series-shares/series/abc').set('Cookie', alice.cookie).expect(400);
    await request(app).patch('/api/profile').set('Cookie', bob.cookie)
      .send({ audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR', visibility: { watchingProgress: 'friends', subscriptions: 'friends', audioPreference: 'friends' } }).expect(200);
    await request(app).patch('/api/profile').set('Cookie', dora.cookie)
      .send({ audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR', visibility: { watchingProgress: 'private', subscriptions: 'private', audioPreference: 'private' } }).expect(200);
    const viki = await request(app).post('/api/admin/streaming-services').set('Cookie', adminCookie)
      .send({ name: 'Rakuten Viki', websiteUrl: 'https://www.viki.com', isActive: true }).expect(201);
    const vikiId = String(viki.body.service.id);
    await request(app).post('/api/subscriptions').set('Cookie', bob.cookie)
      .send({ streamingServiceId: vikiId, startDate: '2025-01-01', renewalPeriod: 'monthly' }).expect(201);
    await request(app).post('/api/subscriptions').set('Cookie', dora.cookie)
      .send({ streamingServiceId: vikiId, startDate: '2025-01-01', renewalPeriod: 'monthly' }).expect(201);
    await request(app).post('/api/series/169/streaming-availability').set('Cookie', adminCookie)
      .send({ streamingServiceId: vikiId, countryCode: 'BR', subtitledOnly: true, subtitleLanguages: ['pt-BR'] }).expect(201);
    await request(app).post('/api/watchlist').set('Cookie', bob.cookie).send({ seriesId: 169, status: 'watching' }).expect(201);
    await request(app).put('/api/watchlist/169/episodes/101').set('Cookie', bob.cookie).send({ watched: true }).expect(200);
    await request(app).put('/api/watchlist/169/episodes/104').set('Cookie', bob.cookie).send({ watched: true }).expect(200);
    await request(app).post('/api/series-shares').set('Cookie', alice.cookie).send({ seriesId: 169, recipientUserIds: [bob.userId, dora.userId], note: 'Enjoy!' }).expect(201);
    const inbox = await request(app).get('/api/series-shares/inbox').set('Cookie', bob.cookie).expect(200);
    await request(app).delete(`/api/series-shares/${inbox.body.items[0].id}`).set('Cookie', bob.cookie).expect(204);
    const tracking = await request(app).get('/api/series-shares/series/169').set('Cookie', alice.cookie).expect(200);
    const bobRow = tracking.body.sent.find((r: { recipient: { userId: string } }) => r.recipient.userId === bob.userId);
    const doraRow = tracking.body.sent.find((r: { recipient: { userId: string } }) => r.recipient.userId === dora.userId);
    expect(bobRow).toMatchObject({ progressHidden: false, watchStatus: 'watching', watchedEpisodes: 2, totalEpisodes: 4, progressPercent: 50, furthestWatchedEpisode: { season: 2, number: 4 } });
    expect(doraRow).toMatchObject({ progressHidden: true, watchStatus: null, progressPercent: null, watchedEpisodes: null, totalEpisodes: null, furthestWatchedEpisode: null });
    const candRes = await request(app).get('/api/series-shares/series/169/candidates').set('Cookie', alice.cookie).expect(200);
    const bobCand = candRes.body.candidates.find((c: { userId: string }) => c.userId === bob.userId);
    const doraCand = candRes.body.candidates.find((c: { userId: string }) => c.userId === dora.userId);
    expect(bobCand).toMatchObject({ alreadyRecommendedByMe: true, watchStatus: 'watching', audioCompatibility: { status: 'incompatible', severity: 'warning', reason: 'subtitled_only_platform', conflictingPlatformNames: ['Rakuten Viki'] } });
    expect(doraCand).toMatchObject({ progressHidden: true, watchStatus: null, subscriptionsHidden: true, activeSubscriptions: [], audioPreferenceHidden: true, audioCompatibility: null });
    await request(app).delete(`/api/friends/${bob.userId}`).set('Cookie', alice.cookie).expect(204);
    const afterUnfriend = await request(app).get('/api/series-shares/series/169').set('Cookie', alice.cookie).expect(200);
    expect(afterUnfriend.body.sent.some((r: { recipient: { userId: string } }) => r.recipient.userId === bob.userId)).toBe(false);
  });
});
