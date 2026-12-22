import bcrypt from 'bcryptjs';
import { execFile } from 'node:child_process';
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

describe('Series Shares Migration (IT-01)', () => {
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

  it('IT-01: rolls back cleanly with down and restores series_shares on up', async () => {
    const appliedRes = await db.query<{ c: number }>(`SELECT COUNT(*)::int AS c FROM pgmigrations WHERE name >= '1765300000000_series-shares'`);
    await runTestMigration('down', appliedRes.rows[0].c);
    try {
      expect((await db.query("SELECT to_regclass('public.series_shares') AS tbl")).rows[0].tbl).toBeNull();
    } finally {
      await runTestMigration('up');
    }
    expect((await db.query("SELECT to_regclass('public.series_shares') AS tbl")).rows[0].tbl).toBe('series_shares');
  });

  it('IT-01: enforces non-self, note length, active unique deduplication, and post-dismiss re-insert', async () => {
    const senderId = await resetTestDatabase(db);
    const recipientId = await createSeedUser(db, 'ss-mig-recipient');
    const insertSql = `INSERT INTO series_shares (id, sender_user_id, recipient_user_id, series_id, series_name, series_tvmaze_url, note)
      VALUES ($1, $2, $3, $4, 'Dark', 'https://tvmaze.com/shows/1', $5)`;
    await expect(db.query(insertSql, ['11111111-1111-4111-8111-111111111111', senderId, senderId, 1, null])).rejects.toThrow();
    await expect(db.query(insertSql, ['11111111-1111-4111-8111-111111111112', senderId, recipientId, 1, 'x'.repeat(281)])).rejects.toThrow();
    await db.query(insertSql, ['11111111-1111-4111-8111-111111111113', senderId, recipientId, 1, 'Great show']);
    await expect(db.query(insertSql, ['11111111-1111-4111-8111-111111111114', senderId, recipientId, 1, 'Dup'])).rejects.toThrow();
    await db.query('UPDATE series_shares SET dismissed_at = NOW() WHERE id = $1', ['11111111-1111-4111-8111-111111111113']);
    await db.query(insertSql, ['11111111-1111-4111-8111-111111111115', senderId, recipientId, 1, 'Re-shared']);
    await db.query('DELETE FROM users WHERE id = $1', [recipientId]);
    expect((await db.query('SELECT COUNT(*)::int AS c FROM series_shares')).rows[0].c).toBe(0);
  });
});
