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

describe('Shared Lists Migration (IT-01)', () => {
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

  it('IT-01: rolls back cleanly with down and restores private visibility default and list_shares on up', async () => {
    const ownerId = await resetTestDatabase(db);
    await db.query("INSERT INTO user_lists (id, user_id, is_system, system_key, entity_type, name, icon, color) VALUES ('l1', $1, FALSE, NULL, 'series', 'Favs', 'star', 'cyan')", [ownerId]);
    const countRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1765200000000'");
    await runTestMigration('down', Number(countRes.rows[0].total));
    try {
      expect((await db.query("SELECT to_regclass('public.list_shares') AS tbl")).rows[0].tbl).toBeNull();
    } finally {
      await runTestMigration('up');
    }
    expect((await db.query("SELECT to_regclass('public.list_shares') AS tbl")).rows[0].tbl).toBe('list_shares');
    const listRow = await db.query("SELECT visibility FROM user_lists WHERE id = 'l1'");
    expect(listRow.rows[0].visibility).toBe('private');
  });

  it('IT-01: enforces visibility CHECK constraint and cascades list_shares deletion', async () => {
    const ownerId = await resetTestDatabase(db);
    const friendId = await createSeedUser(db, 'share-friend');
    await db.query("INSERT INTO user_lists (id, user_id, is_system, system_key, entity_type, name, icon, color) VALUES ('l2', $1, FALSE, NULL, 'series', 'Watch', 'tv', 'violet')", [ownerId]);
    await expect(db.query("UPDATE user_lists SET visibility = 'everyone' WHERE id = 'l2'")).rejects.toMatchObject({ code: '23514' });
    await db.query("UPDATE user_lists SET visibility = 'selected' WHERE id = 'l2'");
    await db.query("INSERT INTO list_shares (list_id, shared_with_user_id) VALUES ('l2', $1)", [friendId]);
    await db.query("DELETE FROM user_lists WHERE id = 'l2'");
    expect((await db.query("SELECT * FROM list_shares WHERE list_id = 'l2'")).rows).toHaveLength(0);
  });
});
