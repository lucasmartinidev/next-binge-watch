import bcrypt from 'bcryptjs';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PasswordService } from '../services/passwordService';
import { UserManagementService } from '../services/userManagementService';
import { closeDatabase, type DatabaseClient } from './database';
import { SessionRepository } from './sessionRepository';
import { getTestDatabaseUrl, openTestDatabase, resetTestDatabase } from './testDatabase';
import { UserRepository } from './userRepository';

const runExecFile = promisify(execFile);
const BACKEND_ROOT = resolve(__dirname, '../..');
const MIGRATE_BIN = resolve(BACKEND_ROOT, 'node_modules/node-pg-migrate/bin/node-pg-migrate.js');
const PRELOAD_ENV = resolve(BACKEND_ROOT, 'scripts/preload-env.cjs');

async function runTestMigration(direction: 'up' | 'down', count?: number): Promise<void> {
  const args = ['-r', PRELOAD_ENV, MIGRATE_BIN, direction, '-m', 'migrations', '-d', 'TEST_DATABASE_URL'];
  if (count !== undefined) args.push(String(count));
  await runExecFile(process.execPath, args, {
    cwd: BACKEND_ROOT,
    env: { ...process.env, TEST_DATABASE_URL: getTestDatabaseUrl() },
  });
}

async function createSeedUser(db: DatabaseClient, username: string): Promise<string> {
  const passwordService = new PasswordService('test-pepper', 4);
  const service = new UserManagementService({ userRepo: new UserRepository(db), sessionRepo: new SessionRepository(db), passwordService });
  const clientSalt = await passwordService.generateClientSalt();
  const clientHash = await bcrypt.hash('StrongPass123!', clientSalt);
  return (await service.createUser({ username, email: `${username}@example.com`, role: 'USER', clientSalt, passwordHash: clientHash })).id;
}

describe('Friend Circles Migration (IT-01)', () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    await runTestMigration('up');
    db = await openTestDatabase();
  });

  afterAll(async () => {
    await runTestMigration('up');
    await resetTestDatabase(db);
    await closeDatabase(db);
  });

  it('IT-01: rolls back cleanly with down and recreates tables on up', async () => {
    await resetTestDatabase(db);
    const countRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1765100000000'");
    await runTestMigration('down', Number(countRes.rows[0].total));
    try {
      for (const table of ['friend_circle_members', 'friend_circles']) {
        expect((await db.query(`SELECT to_regclass('public.${table}') AS table_name`)).rows[0].table_name).toBeNull();
      }
    } finally {
      await runTestMigration('up');
    }
    for (const table of ['friend_circle_members', 'friend_circles']) {
      expect((await db.query(`SELECT to_regclass('public.${table}') AS table_name`)).rows[0].table_name).toBe(table);
    }
  });

  it('IT-01: enforces per-owner case-insensitive uniqueness, color/length CHECKs, and cascade delete', async () => {
    const ownerA = await resetTestDatabase(db);
    const ownerB = await createSeedUser(db, 'circle-b');
    const circleId = randomUUID();
    await db.query('INSERT INTO friend_circles (id, user_id, name, color) VALUES ($1, $2, $3, $4)', [circleId, ownerA, 'Family', 'violet']);
    await expect(db.query('INSERT INTO friend_circles (id, user_id, name) VALUES ($1, $2, $3)', [randomUUID(), ownerA, 'family'])).rejects.toMatchObject({ code: '23505' });
    await db.query('INSERT INTO friend_circles (id, user_id, name) VALUES ($1, $2, $3)', [randomUUID(), ownerB, 'family']);
    await expect(db.query('INSERT INTO friend_circles (id, user_id, name) VALUES ($1, $2, $3)', [randomUUID(), ownerA, '   '])).rejects.toMatchObject({ code: '23514' });
    await expect(db.query('INSERT INTO friend_circles (id, user_id, name, color) VALUES ($1, $2, $3, $4)', [randomUUID(), ownerA, 'Work', 'neon-red'])).rejects.toMatchObject({ code: '23514' });
    await expect(db.query('INSERT INTO friend_circles (id, user_id, name, description) VALUES ($1, $2, $3, $4)', [randomUUID(), ownerA, 'Work', 'd'.repeat(141)])).rejects.toMatchObject({ code: '23514' });
    await db.query('INSERT INTO friend_circle_members (circle_id, friend_user_id) VALUES ($1, $2)', [circleId, ownerB]);
    await db.query('DELETE FROM friend_circles WHERE id = $1', [circleId]);
    expect((await db.query('SELECT * FROM friend_circle_members WHERE circle_id = $1', [circleId])).rows).toHaveLength(0);
  });
});
