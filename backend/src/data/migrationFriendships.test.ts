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
const TEST_PEPPER = 'test-pepper';
const TEST_ROUNDS = 4;

async function runTestMigration(direction: 'up' | 'down', count?: number): Promise<void> {
  const args = ['-r', PRELOAD_ENV, MIGRATE_BIN, direction, '-m', 'migrations', '-d', 'TEST_DATABASE_URL'];
  if (count !== undefined) args.push(String(count));
  await runExecFile(process.execPath, args, {
    cwd: BACKEND_ROOT,
    env: { ...process.env, TEST_DATABASE_URL: getTestDatabaseUrl() },
  });
}

async function createSeedUser(db: DatabaseClient, username: string): Promise<string> {
  const passwordService = new PasswordService(TEST_PEPPER, TEST_ROUNDS);
  const service = new UserManagementService({ userRepo: new UserRepository(db), sessionRepo: new SessionRepository(db), passwordService });
  const clientSalt = await passwordService.generateClientSalt();
  const clientHash = await bcrypt.hash('StrongPass123!', clientSalt);
  const created = await service.createUser({ username, email: `${username}@example.com`, role: 'USER', clientSalt, passwordHash: clientHash });
  return created.id;
}

describe('User Friendships Migration (IT-01)', () => {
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
    const countRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1765000000000'");
    await runTestMigration('down', Number(countRes.rows[0].total));
    try {
      for (const table of ['friend_requests', 'user_friendships', 'user_blocks']) {
        const res = await db.query(`SELECT to_regclass('public.${table}') AS table_name`);
        expect(res.rows[0].table_name).toBeNull();
      }
    } finally {
      await runTestMigration('up');
    }
    for (const table of ['friend_requests', 'user_friendships', 'user_blocks']) {
      const res = await db.query(`SELECT to_regclass('public.${table}') AS table_name`);
      expect(res.rows[0].table_name).toBe(table);
    }
  });

  it('IT-01: enforces self-reference checks, canonical pair ordering, opposite-direction uniqueness, and message length', async () => {
    const userA = await resetTestDatabase(db);
    const userB = await createSeedUser(db, 'friend-b');
    const [lowId, highId] = userA < userB ? [userA, userB] : [userB, userA];
    await expect(db.query('INSERT INTO friend_requests (id, sender_id, recipient_id) VALUES ($1, $2, $2)', [randomUUID(), userA])).rejects.toMatchObject({ code: '23514' });
    await expect(db.query('INSERT INTO friend_requests (id, sender_id, recipient_id, message) VALUES ($1, $2, $3, $4)', [randomUUID(), userA, userB, 'x'.repeat(201)])).rejects.toMatchObject({ code: '23514' });
    await db.query('INSERT INTO friend_requests (id, sender_id, recipient_id, message) VALUES ($1, $2, $3, $4)', [randomUUID(), userA, userB, 'Hi!']);
    await expect(db.query('INSERT INTO friend_requests (id, sender_id, recipient_id) VALUES ($1, $2, $3)', [randomUUID(), userB, userA])).rejects.toMatchObject({ code: '23505' });
    await expect(db.query('INSERT INTO user_friendships (user_low_id, user_high_id) VALUES ($1, $2)', [highId, lowId])).rejects.toMatchObject({ code: '23514' });
    await expect(db.query('INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $1)', [userA])).rejects.toMatchObject({ code: '23514' });
  });
});
