import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { openTestDatabase, resetTestDatabase } from '../data/testDatabase';
import { signInAs, signInAsAdmin } from '../routes/routeTestAuth';

async function createSecondaryUser(app: Express, adminCookie: string, username: string) {
  const password = 'UserPass123!';
  const salt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash(password, salt);
  const res = await request(app).post('/api/users').set('Cookie', adminCookie)
    .send({ username, email: `${username}@example.com`, role: 'USER', clientSalt: salt, passwordHash });
  return { userId: String(res.body.user.id), password };
}

async function seedAliceActivity(app: Express, db: DatabaseClient, userId: string, cookie: string) {
  await db.query("INSERT INTO watchlist_items (user_id, series_id, name, status, genres, tvmaze_url) VALUES ($1, 169, 'Breaking Bad', 'watching', '[]'::jsonb, 'https://tvmaze.com/shows/169')", [userId]);
  await db.query('INSERT INTO watched_episodes (user_id, series_id, episode_id, season_number, episode_number) VALUES ($1, 169, 12192, 1, 1)', [userId]);
  const services = await db.query("SELECT id, name FROM streaming_services WHERE name IN ('Netflix', 'Max') ORDER BY name ASC");
  await request(app).post('/api/subscriptions').set('Cookie', cookie).send({ streamingServiceId: services.rows[1].id, startDate: '2026-01-01', renewalPeriod: 'monthly', price: 49.9, notes: 'Secret note' });
  const maxSub = await request(app).post('/api/subscriptions').set('Cookie', cookie).send({ streamingServiceId: services.rows[0].id, startDate: '2026-01-01', renewalPeriod: 'monthly' });
  await request(app).patch(`/api/subscriptions/${maxSub.body.subscription.id}/inactivate`).set('Cookie', cookie).send({ endDate: '2026-02-01' });
}

describe('User Profile Routes (IT-03, IT-04)', () => {
  let db: DatabaseClient;
  let app: Express;

  beforeAll(async () => {
    db = await openTestDatabase();
    app = createApp({ db, auth: { bcryptRounds: 4, saltPepper: 'test-pepper' } });
  });

  afterAll(async () => { await closeDatabase(db); });

  it('IT-03: rejects unauthenticated callers, returns privacy-first defaults, and persists updates/validation errors', async () => {
    await resetTestDatabase(db);
    expect((await request(app).get('/api/profile')).status).toBe(401);
    expect((await request(app).patch('/api/profile').send({ bio: 'x' })).status).toBe(401);
    expect((await request(app).get('/api/profiles/admin')).status).toBe(401);
    const { cookie } = await signInAsAdmin(app);
    const initial = await request(app).get('/api/profile').set('Cookie', cookie);
    expect(initial.status).toBe(200);
    expect(initial.body.profile).toMatchObject({
      isOwner: true,
      avatarColor: 'cyan',
      audioPreference: null,
      preferredAudioLanguage: null,
      visibility: {
        displayName: 'public',
        avatar: 'public',
        bio: 'private',
        stats: 'private',
        subscriptions: 'private',
        audioPreference: 'friends',
        watchingProgress: 'friends',
      },
    });
    const badAudio = await request(app).patch('/api/profile?lang=pt-BR').set('Cookie', cookie).send({ audioPreference: 'nope' });
    expect(badAudio.status).toBe(400);
    expect(badAudio.body.error.message).toContain('preferência');
    const invalid = await request(app).patch('/api/profile?lang=pt-BR').set('Cookie', cookie).send({ country: 'BRA' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.message).toContain('ISO');
    const updated = await request(app).patch('/api/profile').set('Cookie', cookie).send({
      displayName: 'Admin One', bio: 'Binge watcher', avatarColor: 'violet', country: 'br',
      audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR',
      visibility: { bio: 'public', stats: 'public', subscriptions: 'friends', audioPreference: 'friends', watchingProgress: 'private' },
    });
    expect(updated.status).toBe(200);
    expect(updated.body.profile).toMatchObject({
      displayName: 'Admin One', bio: 'Binge watcher', avatarColor: 'violet', country: 'BR',
      audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR',
      visibility: { audioPreference: 'friends', watchingProgress: 'private' },
    });
  });

  it('IT-04: filters cross-user lookups and projects active non-billing subscriptions without private leakage', async () => {
    await resetTestDatabase(db);
    const admin = await signInAsAdmin(app);
    const alice = await createSecondaryUser(app, admin.cookie, 'alice-prof');
    const bob = await createSecondaryUser(app, admin.cookie, 'bob-prof');
    const aliceAuth = await signInAs(app, 'alice-prof', alice.password);
    const bobAuth = await signInAs(app, 'bob-prof', bob.password);
    await seedAliceActivity(app, db, alice.userId, aliceAuth.cookie);
    await request(app).patch('/api/profile').set('Cookie', aliceAuth.cookie).send({
      displayName: 'Alice P.', bio: 'Public bio', country: 'BR',
      audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR',
      visibility: { bio: 'public', stats: 'public', subscriptions: 'public', country: 'friends', audioPreference: 'friends' },
    });
    const res = await request(app).get('/api/profiles/ALICE-PROF').set('Cookie', bobAuth.cookie);
    expect(res.status).toBe(200);
    expect(res.body.profile).toMatchObject({
      username: 'alice-prof', isOwner: false, displayName: 'Alice P.', bio: 'Public bio',
      country: null, audioPreference: null, preferredAudioLanguage: null, memberSince: null,
      stats: { totalSeries: 1, watching: 1, watchedEpisodes: 1 },
    });
    const reqRes = await request(app).post('/api/friend-requests').set('Cookie', aliceAuth.cookie).send({ targetUserId: bob.userId });
    await request(app).post(`/api/friend-requests/${reqRes.body.request.id}/accept`).set('Cookie', bobAuth.cookie);
    const friendRes = await request(app).get('/api/profiles/ALICE-PROF').set('Cookie', bobAuth.cookie);
    expect(friendRes.status).toBe(200);
    expect(friendRes.body.profile).toMatchObject({ audioPreference: 'dubbed_only', preferredAudioLanguage: 'pt-BR' });
    await request(app).patch('/api/profile').set('Cookie', aliceAuth.cookie).send({ visibility: { audioPreference: 'private' } });
    const privateRes = await request(app).get('/api/profiles/ALICE-PROF').set('Cookie', bobAuth.cookie);
    expect(privateRes.body.profile).toMatchObject({ audioPreference: null, preferredAudioLanguage: null });
    expect(res.body.profile.subscriptions).toHaveLength(1);
    expect(res.body.profile.subscriptions[0]).toEqual({ id: expect.any(String), streamingService: expect.objectContaining({ name: 'Netflix' }) });
    expect(res.body.profile.email).toBeUndefined();
    expect(res.body.profile.visibility).toBeUndefined();
    expect(res.body.profile.updatedAt).toBeUndefined();
  });

  it('IT-04: returns indistinguishable 404 payloads for nonexistent and inactive users', async () => {
    await resetTestDatabase(db);
    const admin = await signInAsAdmin(app);
    const bob = await createSecondaryUser(app, admin.cookie, 'bob-404');
    const inactive = await createSecondaryUser(app, admin.cookie, 'inactive-404');
    await request(app).patch('/api/users/' + inactive.userId).set('Cookie', admin.cookie).send({ isActive: false });
    const bobAuth = await signInAs(app, 'bob-404', bob.password);
    const missing = await request(app).get('/api/profiles/unknown-user').set('Cookie', bobAuth.cookie);
    const deactivated = await request(app).get('/api/profiles/inactive-404').set('Cookie', bobAuth.cookie);
    expect(missing.status).toBe(404);
    expect(deactivated.status).toBe(404);
    expect(deactivated.body).toEqual(missing.body);
  });
});
