import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { closeDatabase, type DatabaseClient } from '../data/database';
import { INITIAL_STREAMING_SERVICES } from '../data/streamingServiceSeed';
import { openTestDatabase } from '../data/testDatabase';
import { signInAs, signInAsAdmin } from './routeTestAuth';

async function createViewerCookie(app: ReturnType<typeof createApp>, adminCookie: string): Promise<string> {
  const clientSalt = await bcrypt.genSalt(4);
  const passwordHash = await bcrypt.hash('viewer-pass-123', clientSalt);
  await request(app).post('/api/users').set('Cookie', adminCookie).send({
    username: 'Catalog-Viewer', email: 'catalog-viewer@example.com', role: 'USER', clientSalt, passwordHash,
  });
  return (await signInAs(app, 'Catalog-Viewer', 'viewer-pass-123')).cookie;
}

describe('Streaming Services Catalog HTTP integration (IT-01 to IT-07)', () => {
  let db: DatabaseClient;

  beforeEach(async () => {
    db = await openTestDatabase();
  });

  afterEach(async () => {
    await db.query('DROP TABLE IF EXISTS test_streaming_fk_probe').catch(() => undefined);
    await closeDatabase(db);
  });

  it('IT-01, IT-06: returns 6 seeded active services publicly and blocks unauthenticated/USER admin mutations', async () => {
    const app = createApp({ db, auth: { bcryptRounds: 4 } });
    const publicRes = await request(app).get('/api/streaming-services');
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.services).toHaveLength(6);
    expect(publicRes.body.services.map((s: { name: string }) => s.name)).toEqual(INITIAL_STREAMING_SERVICES.map((s) => s.name));
    expect((await request(app).get('/api/admin/streaming-services')).status).toBe(401);
    expect((await request(app).post('/api/admin/streaming-services').send({ name: 'MUBI', websiteUrl: 'https://mubi.com' })).status).toBe(401);
    const admin = await signInAsAdmin(app);
    const viewerCookie = await createViewerCookie(app, admin.cookie);
    expect((await request(app).get('/api/admin/streaming-services').set('Cookie', viewerCookie)).status).toBe(403);
    expect((await request(app).post('/api/admin/streaming-services').set('Cookie', viewerCookie).send({ name: 'MUBI', websiteUrl: 'https://mubi.com' })).status).toBe(403);
    expect((await request(app).patch(`/api/admin/streaming-services/${publicRes.body.services[0].id}`).set('Cookie', viewerCookie).send({ isActive: false })).status).toBe(403);
    expect((await request(app).delete(`/api/admin/streaming-services/${publicRes.body.services[0].id}`).set('Cookie', viewerCookie)).status).toBe(403);
  });

  it('IT-02, IT-03: validates, creates, detects case-insensitive conflicts in en/pt-BR, edits, and clears logoUrl', async () => {
    const app = createApp({ db, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const created = await request(app).post('/api/admin/streaming-services').set('Cookie', admin.cookie).send({
      name: 'Viki Rakuten', websiteUrl: 'https://www.viki.com', logoUrl: 'https://cdn.example.com/viki.png',
    });
    expect(created.status).toBe(201);
    expect(created.body.service).toMatchObject({ name: 'Viki Rakuten', countries: ['BR'], isActive: true, logoUrl: 'https://cdn.example.com/viki.png' });
    const dupEn = await request(app).post('/api/admin/streaming-services?lang=en').set('Cookie', admin.cookie).send({ name: 'viki rakuten', websiteUrl: 'https://www.viki.com' });
    expect(dupEn.status).toBe(409);
    const dupPt = await request(app).post('/api/admin/streaming-services?lang=pt-BR').set('Cookie', admin.cookie).send({ name: 'VIKI RAKUTEN', websiteUrl: 'https://www.viki.com' });
    expect(dupPt.status).toBe(409);
    expect(dupPt.body.error.message).toContain('Já existe');
    const badUrl = await request(app).post('/api/admin/streaming-services').set('Cookie', admin.cookie).send({ name: 'Bad', websiteUrl: 'javascript:alert(1)' });
    expect(badUrl.status).toBe(400);
    const updated = await request(app).patch(`/api/admin/streaming-services/${created.body.service.id}`).set('Cookie', admin.cookie).send({ name: 'Viki', logoUrl: '', countries: ['br', 'us'] });
    expect(updated.status).toBe(200);
    expect(updated.body.service).toMatchObject({ name: 'Viki', logoUrl: null, countries: ['BR', 'US'] });
    const conflictPatch = await request(app).patch(`/api/admin/streaming-services/${created.body.service.id}`).set('Cookie', admin.cookie).send({ name: 'netflix' });
    expect(conflictPatch.status).toBe(409);
    expect((await request(app).patch('/api/admin/streaming-services/550e8400-e29b-41d4-a716-446655440000').set('Cookie', admin.cookie).send({ isActive: false })).status).toBe(404);
  });

  it('IT-04, IT-05, IT-07: handles deactivation visibility, admin filtering/sorting, unused delete, and FK 409 protection', async () => {
    const app = createApp({ db, auth: { bcryptRounds: 4 } });
    const admin = await signInAsAdmin(app);
    const created = (await request(app).post('/api/admin/streaming-services').set('Cookie', admin.cookie).send({ name: 'Crunchyroll', websiteUrl: 'https://www.crunchyroll.com' })).body.service;
    await request(app).patch(`/api/admin/streaming-services/${created.id}`).set('Cookie', admin.cookie).send({ isActive: false });
    expect((await request(app).get('/api/streaming-services')).body.services.some((s: { id: string }) => s.id === created.id)).toBe(false);
    const inactiveList = await request(app).get('/api/admin/streaming-services?status=inactive&q=crunch').set('Cookie', admin.cookie);
    expect(inactiveList.body.services.map((s: { name: string }) => s.name)).toEqual(['Crunchyroll']);
    const activeList = await request(app).get('/api/admin/streaming-services?status=active&q=net').set('Cookie', admin.cookie);
    expect(activeList.body.services.map((s: { name: string }) => s.name)).toEqual(['Netflix']);
    const allAdmin = await request(app).get('/api/admin/streaming-services').set('Cookie', admin.cookie);
    expect(allAdmin.body.services.at(-1).id).toBe(created.id);
    expect((await request(app).get('/api/admin/streaming-services?status=archived').set('Cookie', admin.cookie)).status).toBe(400);
    await db.query('CREATE TABLE test_streaming_fk_probe (streaming_service_id uuid NOT NULL REFERENCES streaming_services(id) ON DELETE RESTRICT)');
    await db.query('INSERT INTO test_streaming_fk_probe (streaming_service_id) VALUES ($1)', [created.id]);
    const blockedDelete = await request(app).delete(`/api/admin/streaming-services/${created.id}?lang=en`).set('Cookie', admin.cookie);
    expect(blockedDelete.status).toBe(409);
    expect(blockedDelete.body.error.message).toContain('Deactivate it instead');
    await db.query('DROP TABLE test_streaming_fk_probe');
    await request(app).patch(`/api/admin/streaming-services/${created.id}`).set('Cookie', admin.cookie).send({ isActive: true });
    expect((await request(app).get('/api/streaming-services')).body.services.some((s: { id: string }) => s.id === created.id)).toBe(true);
    expect((await request(app).delete(`/api/admin/streaming-services/${created.id}`).set('Cookie', admin.cookie)).status).toBe(204);
    expect((await request(app).delete(`/api/admin/streaming-services/${created.id}`).set('Cookie', admin.cookie)).status).toBe(404);
  });
});
