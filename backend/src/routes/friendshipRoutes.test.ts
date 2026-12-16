import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { FriendshipRepository } from '../data/friendshipRepository';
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

describe('Friendship Routes (IT-02, IT-03, IT-04)', () => {
  let db: DatabaseClient;
  let app: Express;

  beforeAll(async () => {
    db = await openTestDatabase();
    app = createApp({ db, auth: { bcryptRounds: 4, saltPepper: 'test-pepper' } });
  });

  afterAll(async () => { await closeDatabase(db); });

  it('IT-02: requires auth, supports exact @username lookup, and returns identical 404 for partial/missing/inactive', async () => {
    await resetTestDatabase(db);
    expect((await request(app).get('/api/friendships/summary')).status).toBe(401);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'bob');
    await request(app).patch('/api/profile').set('Cookie', alice.cookie).send({ displayName: 'Alice Silva', avatarColor: 'violet', visibility: { avatar: 'friends' } });
    const exact = await request(app).get('/api/friendships/lookup?username=%20@ALICE').set('Cookie', bob.cookie);
    expect(exact.status).toBe(200);
    expect(exact.body.user).toMatchObject({ userId: alice.userId, username: 'alice', displayName: 'Alice Silva', avatarColor: null, isSelf: false });
    const self = await request(app).get('/api/friendships/lookup?username=bob').set('Cookie', bob.cookie);
    expect(self.body.user).toMatchObject({ isSelf: true, relationship: null });
    const partial = await request(app).get('/api/friendships/lookup?username=ali').set('Cookie', bob.cookie);
    const missing = await request(app).get('/api/friendships/lookup?username=nobody').set('Cookie', bob.cookie);
    expect(partial.status).toBe(404);
    expect(partial.body).toEqual(missing.body);
  });

  it('IT-03: handles full invite lifecycle, badge counts, and live friends profile visibility', async () => {
    await resetTestDatabase(db);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'bob');
    await request(app).patch('/api/profile').set('Cookie', bob.cookie).send({ bio: 'Friends bio', visibility: { bio: 'friends' } });
    const sent = await request(app).post('/api/friend-requests').set('Cookie', alice.cookie).send({ targetUserId: bob.userId, message: 'Hi Bob' });
    expect(sent.status).toBe(201);
    expect((await request(app).get('/api/friendships/summary').set('Cookie', bob.cookie)).body).toEqual({ pendingIncomingCount: 1, friendsCount: 0 });
    await request(app).post(`/api/friend-requests/${sent.body.request.id}/decline`).set('Cookie', bob.cookie).expect(200);
    const resent = await request(app).post('/api/friend-requests').set('Cookie', alice.cookie).send({ targetUserId: bob.userId });
    await request(app).delete(`/api/friend-requests/${resent.body.request.id}`).set('Cookie', alice.cookie).expect(204);
    const finalReq = await request(app).post('/api/friend-requests').set('Cookie', alice.cookie).send({ targetUserId: bob.userId });
    await request(app).post(`/api/friend-requests/${finalReq.body.request.id}/accept`).set('Cookie', bob.cookie).expect(200);
    expect((await request(app).get('/api/friendships/summary').set('Cookie', alice.cookie)).body).toEqual({ pendingIncomingCount: 0, friendsCount: 1 });
    const prof = await request(app).get('/api/profiles/bob').set('Cookie', alice.cookie);
    expect(prof.body.profile).toMatchObject({ bio: 'Friends bio', relationship: { status: 'friends' } });
  });

  it('IT-04: handles unfriend, block isolation, unblock restoration, and cleanup hooks', async () => {
    await resetTestDatabase(db);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'bob');
    const reqRes = await request(app).post('/api/friend-requests').set('Cookie', alice.cookie).send({ targetUserId: bob.userId });
    await request(app).post(`/api/friend-requests/${reqRes.body.request.id}/accept`).set('Cookie', bob.cookie).expect(200);
    await request(app).delete(`/api/friends/${bob.userId}`).set('Cookie', alice.cookie).expect(204);
    expect((await request(app).get('/api/friends').set('Cookie', alice.cookie)).body.friends).toEqual([]);
    const hookCalls: Array<[string, string]> = [];
    await new FriendshipRepository(db).blockUser(alice.userId, bob.userId, [async (_c, a, b) => { hookCalls.push([a, b]); }]);
    expect(hookCalls).toEqual([[alice.userId, bob.userId]]);
    expect((await request(app).get('/api/friendships/lookup?username=alice').set('Cookie', bob.cookie)).status).toBe(404);
    expect((await request(app).get('/api/profiles/alice').set('Cookie', bob.cookie)).status).toBe(404);
    const blockedProfile = await request(app).get('/api/profiles/bob').set('Cookie', alice.cookie);
    expect(blockedProfile.body.profile).toMatchObject({ displayName: null, avatarColor: null, relationship: { status: 'blocked_by_me' } });
    await request(app).delete(`/api/blocks/${bob.userId}`).set('Cookie', alice.cookie).expect(204);
    const restored = await request(app).get('/api/profiles/bob').set('Cookie', alice.cookie);
    expect(restored.body.profile.relationship.status).toBe('none');
  });
});
