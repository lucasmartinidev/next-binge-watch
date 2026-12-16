import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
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

describe('Shared List Routes (IT-02, IT-03, IT-04)', () => {
  let db: DatabaseClient;
  let app: Express;

  beforeAll(async () => {
    db = await openTestDatabase();
    app = createApp({ db, auth: { bcryptRounds: 4, saltPepper: 'test-pepper' }, fetchFn: async () => new Response(JSON.stringify({ id: 169, _embedded: { episodes: [{}, {}] } }), { status: 200 }) });
  });

  afterAll(async () => { await closeDatabase(db); });

  it('IT-02 & IT-03: enforces sharing config, cross-user visibility matrix, and zero-leakage projection', async () => {
    await resetTestDatabase(db);
    expect((await request(app).get('/api/shared/lists')).status).toBe(401);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'bob');
    const carol = await createUserAndSignIn(app, adminCookie, 'carol');
    await befriend(app, alice, bob);
    await db.query("INSERT INTO watchlist_items (user_id, series_id, name, status, genres, tvmaze_url) VALUES ($1, 169, 'Breaking Bad', 'watching', '[\"Drama\"]'::jsonb, 'https://tvmaze.com/shows/169')", [alice.userId]);
    await db.query('INSERT INTO watched_episodes (user_id, series_id, episode_id, season_number, episode_number) VALUES ($1, 169, 12192, 1, 1)', [alice.userId]);
    const listRes = await request(app).post('/api/lists').set('Cookie', alice.cookie).send({ name: 'Top Sci-Fi', entityType: 'series', icon: 'star', color: 'violet' });
    const listId = listRes.body.id as string;
    await request(app).put(`/api/lists/${listId}/sharing`).set('Cookie', alice.cookie).send({ visibility: 'selected', recipientUserIds: [carol.userId] }).expect(400);
    await request(app).put(`/api/lists/${listId}/sharing`).set('Cookie', alice.cookie).send({ visibility: 'selected', recipientUserIds: [bob.userId] }).expect(200);
    await request(app).put('/api/lists/watching/sharing').set('Cookie', alice.cookie).send({ visibility: 'friends' }).expect(200);
    const bobLists = await request(app).get('/api/profiles/alice/lists').set('Cookie', bob.cookie);
    expect(bobLists.body.lists.map((l: { id: string }) => l.id)).toContain(listId);
    expect(bobLists.body.lists[0].visibility).toBeUndefined();
    const carolLists = await request(app).get('/api/profiles/alice/lists').set('Cookie', carol.cookie);
    expect(carolLists.body.lists).toHaveLength(0);
    await request(app).get(`/api/profiles/alice/lists/${listId}`).set('Cookie', carol.cookie).expect(404);
    const detail = await request(app).get('/api/profiles/alice/lists/watching').set('Cookie', bob.cookie);
    expect(detail.status).toBe(200);
    expect(detail.body.items[0]).toMatchObject({ seriesId: 169, ownerStatus: 'watching', ownerWatchedEpisodes: 1, ownerTotalEpisodes: 2, ownerProgressPercent: 50 });
    expect(detail.body.items[0].watchStreamings).toBeUndefined();
    await request(app).put(`/api/lists/${listId}/sharing`).set('Cookie', alice.cookie).send({ visibility: 'private' }).expect(200);
    expect((await request(app).get(`/api/lists/${listId}/sharing`).set('Cookie', alice.cookie)).body.sharing.recipients).toEqual([]);
  });

  it('IT-04: returns /api/shared/lists, supports leave-share, and cleans up atomically on Unfriend/Block', async () => {
    await resetTestDatabase(db);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'bob');
    await befriend(app, alice, bob);
    const l1 = (await request(app).post('/api/lists').set('Cookie', alice.cookie).send({ name: 'Binge', entityType: 'series', icon: 'tv', color: 'cyan' })).body.id as string;
    const l2 = (await request(app).post('/api/lists').set('Cookie', alice.cookie).send({ name: 'People', entityType: 'person', icon: 'users', color: 'pink' })).body.id as string;
    await request(app).put(`/api/lists/${l1}/sharing`).set('Cookie', alice.cookie).send({ visibility: 'selected', recipientUserIds: [bob.userId] }).expect(200);
    await request(app).put(`/api/lists/${l2}/sharing`).set('Cookie', alice.cookie).send({ visibility: 'selected', recipientUserIds: [bob.userId] }).expect(200);
    expect((await request(app).get('/api/shared/lists').set('Cookie', bob.cookie)).body.lists).toHaveLength(2);
    await request(app).delete(`/api/shared/lists/${l1}`).set('Cookie', bob.cookie).expect(204);
    expect((await request(app).get('/api/shared/lists').set('Cookie', bob.cookie)).body.lists).toHaveLength(1);
    await request(app).delete(`/api/friends/${bob.userId}`).set('Cookie', alice.cookie).expect(204);
    expect((await request(app).get('/api/shared/lists').set('Cookie', bob.cookie)).body.lists).toHaveLength(0);
  });
});
