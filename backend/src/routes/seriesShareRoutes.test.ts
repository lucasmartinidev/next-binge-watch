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

describe('Series Share Routes (IT-02, IT-03)', () => {
  let db: DatabaseClient;
  let app: Express;
  const fetchSpy = vi.fn(async () => new Response(JSON.stringify({
    id: 169, name: 'Breaking Bad', url: 'https://tvmaze.com/shows/169', genres: ['Drama'],
    rating: { average: 9.2 }, image: { medium: 'https://img/169.jpg' }, _embedded: { akas: [] },
  }), { status: 200 }));

  beforeAll(async () => {
    db = await openTestDatabase();
    app = createApp({ db, auth: { bcryptRounds: 4, saltPepper: 'test-pepper' }, fetchFn: fetchSpy as unknown as typeof fetch });
  });

  afterAll(async () => { await closeDatabase(db); });

  it('IT-02 & IT-03: enforces friend validation, server snapshot, upsert deduplication, DB-only inbox, foreign 404, and Unfriend cleanup', async () => {
    await resetTestDatabase(db);
    expect((await request(app).get('/api/series-shares/summary')).status).toBe(401);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'ss-alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'ss-bob');
    const carol = await createUserAndSignIn(app, adminCookie, 'ss-carol');
    await befriend(app, alice, bob);
    await request(app).post('/api/series-shares').set('Cookie', alice.cookie).send({ seriesId: 169, recipientUserIds: [carol.userId] }).expect(400);
    const created = await request(app).post('/api/series-shares').set('Cookie', alice.cookie).send({ seriesId: 169, recipientUserIds: [bob.userId], note: 'First' }).expect(201);
    expect(created.body.deliveredCount).toBe(1);
    fetchSpy.mockClear();
    const inbox1 = await request(app).get('/api/series-shares/inbox').set('Cookie', bob.cookie).expect(200);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(inbox1.body.unreadCount).toBe(1);
    const shareId = String(inbox1.body.items[0].id);
    await request(app).post(`/api/series-shares/${shareId}/read`).set('Cookie', carol.cookie).expect(404);
    await request(app).post(`/api/series-shares/${shareId}/read`).set('Cookie', bob.cookie).expect(204);
    expect((await request(app).get('/api/series-shares/summary').set('Cookie', bob.cookie).expect(200)).body.unreadCount).toBe(0);
    await request(app).post('/api/series-shares').set('Cookie', alice.cookie).send({ seriesId: 169, recipientUserIds: [bob.userId], note: 'Updated' }).expect(201);
    const inbox2 = await request(app).get('/api/series-shares/inbox').set('Cookie', bob.cookie).expect(200);
    expect(inbox2.body.items).toHaveLength(1);
    expect(inbox2.body.items[0].note).toBe('Updated');
    expect(inbox2.body.items[0].isRead).toBe(false);
    await request(app).post('/api/series-shares/read-all').set('Cookie', bob.cookie).expect(200);
    expect((await request(app).get('/api/series-shares/summary').set('Cookie', bob.cookie)).body.unreadCount).toBe(0);
    await request(app).delete(`/api/series-shares/${shareId}`).set('Cookie', bob.cookie).expect(204);
    expect((await request(app).get('/api/series-shares/inbox').set('Cookie', bob.cookie)).body.items).toHaveLength(0);
    await request(app).post('/api/series-shares').set('Cookie', alice.cookie).send({ seriesId: 169, recipientUserIds: [bob.userId], note: 'Before unfriend' }).expect(201);
    await request(app).delete(`/api/friends/${bob.userId}`).set('Cookie', alice.cookie).expect(204);
    expect((await request(app).get('/api/series-shares/inbox').set('Cookie', bob.cookie)).body.items).toHaveLength(0);
  });
});
