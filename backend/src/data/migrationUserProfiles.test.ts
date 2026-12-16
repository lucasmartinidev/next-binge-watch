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

describe('User Profiles Migration & Initialization (IT-01, IT-02)', () => {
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

  it('IT-01: rolls back cleanly with down and backfills existing users with privacy-first defaults on up', async () => {
    const adminId = await resetTestDatabase(db);
    const countRes = await db.query("SELECT COUNT(*)::int AS total FROM pgmigrations WHERE name >= '1764900000000'");
    await runTestMigration('down', Number(countRes.rows[0].total));
    try {
      const dropped = await db.query("SELECT to_regclass('public.user_profiles') AS table_name");
      expect(dropped.rows[0].table_name).toBeNull();
    } finally {
      await runTestMigration('up');
    }
    const profileRes = await db.query('SELECT * FROM user_profiles WHERE user_id = $1', [adminId]);
    expect(profileRes.rows).toHaveLength(1);
    expect(profileRes.rows[0]).toMatchObject({
      user_id: adminId,
      display_name: null,
      bio: null,
      avatar_color: 'cyan',
      country: null,
      visibility_display_name: 'public',
      visibility_avatar: 'public',
      visibility_bio: 'private',
      visibility_country: 'private',
      visibility_member_since: 'private',
      visibility_stats: 'private',
      visibility_subscriptions: 'private',
    });
  });

  it('IT-01: enforces PostgreSQL CHECK constraints for lengths, colors, ISO-2 country, and visibility', async () => {
    const adminId = await resetTestDatabase(db);
    const invalidUpdates = [
      ['UPDATE user_profiles SET display_name = $1 WHERE user_id = $2', ['a'.repeat(61), adminId]],
      ['UPDATE user_profiles SET bio = $1 WHERE user_id = $2', ['b'.repeat(281), adminId]],
      ['UPDATE user_profiles SET avatar_color = $1 WHERE user_id = $2', ['neon-red', adminId]],
      ['UPDATE user_profiles SET country = $1 WHERE user_id = $2', ['BRA', adminId]],
      ['UPDATE user_profiles SET visibility_bio = $1 WHERE user_id = $2', ['everyone', adminId]],
    ] as const;
    for (const [sql, params] of invalidUpdates) {
      await expect(db.query(sql, [...params])).rejects.toMatchObject({ code: '23514' });
    }
  });

  it('IT-02: initializes default user_profiles row automatically on UserManagementService.createUser', async () => {
    await resetTestDatabase(db);
    const passwordService = new PasswordService(TEST_PEPPER, TEST_ROUNDS);
    const service = new UserManagementService({ userRepo: new UserRepository(db), sessionRepo: new SessionRepository(db), passwordService });
    const clientSalt = await passwordService.generateClientSalt();
    const clientHash = await bcrypt.hash('StrongPass123!', clientSalt);
    const created = await service.createUser({ username: 'profile-init', email: 'profile-init@example.com', role: 'USER', clientSalt, passwordHash: clientHash });
    const res = await db.query('SELECT avatar_color, visibility_display_name, visibility_bio FROM user_profiles WHERE user_id = $1', [created.id]);
    expect(res.rows[0]).toEqual({ avatar_color: 'cyan', visibility_display_name: 'public', visibility_bio: 'private' });
  });
});
