import type { DatabaseClient } from './database';

type QueryRunner = Pick<DatabaseClient, 'query'>;

export async function ensureUserProfileForUser(runner: QueryRunner, userId: string): Promise<void> {
  await runner.query(
    'INSERT INTO user_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',
    [userId],
  );
}
