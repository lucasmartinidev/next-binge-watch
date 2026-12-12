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

async function befriend(app: Express, alice: { cookie: string; userId: string }, bob: { cookie: string; userId: string }) {
  const reqRes = await request(app).post('/api/friend-requests').set('Cookie', alice.cookie).send({ targetUserId: bob.userId });
  await request(app).post(`/api/friend-requests/${reqRes.body.request.id}/accept`).set('Cookie', bob.cookie).expect(200);
}

describe('Friend Circle Routes (IT-02, IT-03)', () => {
  let db: DatabaseClient;
  let app: Express;

  beforeAll(async () => {
    db = await openTestDatabase();
    app = createApp({ db, auth: { bcryptRounds: 4, saltPepper: 'test-pepper' } });
  });

  afterAll(async () => { await closeDatabase(db); });

  it('IT-02: handles circle CRUD, many-to-many assignment, cross-owner 404 isolation, and zero-collateral delete', async () => {
    await resetTestDatabase(db);
    expect((await request(app).get('/api/circles')).status).toBe(401);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'bob');
    const carol = await createUserAndSignIn(app, adminCookie, 'carol');
    await befriend(app, alice, bob);
    const c1 = await request(app).post('/api/circles').set('Cookie', alice.cookie).send({ name: 'English Class', color: 'violet', description: 'Group' });
    expect(c1.status).toBe(201);
    const circleId = c1.body.circle.id;
    await request(app).post('/api/circles').set('Cookie', alice.cookie).send({ name: 'english class' }).expect(409);
    await request(app).patch(`/api/circles/${circleId}`).set('Cookie', bob.cookie).send({ name: 'Hack' }).expect(404);
    await request(app).put(`/api/circles/${circleId}/members`).set('Cookie', alice.cookie).send({ friendUserIds: [carol.userId] }).expect(400);
    const assigned = await request(app).put(`/api/circles/${circleId}/members`).set('Cookie', alice.cookie).send({ friendUserIds: [bob.userId] });
    expect(assigned.status).toBe(200);
    expect(assigned.body.circle.memberCount).toBe(1);
    const c2 = await request(app).post('/api/circles').set('Cookie', alice.cookie).send({ name: 'Family' });
    const viaFriend = await request(app).put(`/api/friends/${bob.userId}/circles`).set('Cookie', alice.cookie).send({ circleIds: [c2.body.circle.id] });
    expect(viaFriend.status).toBe(200);
    expect(viaFriend.body.circles.find((c: { id: string }) => c.id === c2.body.circle.id).memberUserIds).toEqual([bob.userId]);
    await request(app).delete(`/api/circles/${c2.body.circle.id}`).set('Cookie', alice.cookie).expect(204);
    expect((await request(app).get('/api/friends').set('Cookie', alice.cookie)).body.friends).toHaveLength(1);
  });

  it('IT-03: cleans up mutual circle memberships atomically on Unfriend and Block', async () => {
    await resetTestDatabase(db);
    const { cookie: adminCookie } = await signInAsAdmin(app);
    const alice = await createUserAndSignIn(app, adminCookie, 'alice');
    const bob = await createUserAndSignIn(app, adminCookie, 'bob');
    await befriend(app, alice, bob);
    const ac = await request(app).post('/api/circles').set('Cookie', alice.cookie).send({ name: 'Work' });
    const bc = await request(app).post('/api/circles').set('Cookie', bob.cookie).send({ name: 'School' });
    await request(app).put(`/api/circles/${ac.body.circle.id}/members`).set('Cookie', alice.cookie).send({ friendUserIds: [bob.userId] }).expect(200);
    await request(app).put(`/api/circles/${bc.body.circle.id}/members`).set('Cookie', bob.cookie).send({ friendUserIds: [alice.userId] }).expect(200);
    await request(app).delete(`/api/friends/${bob.userId}`).set('Cookie', alice.cookie).expect(204);
    expect((await request(app).get('/api/circles').set('Cookie', alice.cookie)).body.circles[0].memberCount).toBe(0);
    expect((await request(app).get('/api/circles').set('Cookie', bob.cookie)).body.circles[0].memberCount).toBe(0);
    await befriend(app, alice, bob);
    await request(app).put(`/api/circles/${ac.body.circle.id}/members`).set('Cookie', alice.cookie).send({ friendUserIds: [bob.userId] }).expect(200);
    await request(app).post('/api/blocks').set('Cookie', bob.cookie).send({ targetUserId: alice.userId }).expect(201);
    expect((await request(app).get('/api/circles').set('Cookie', alice.cookie)).body.circles[0].memberCount).toBe(0);
  });
});
