import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

describe('Audio Preferences & Availability Languages Migration (UT-04)', () => {
  it('UT-04: up adds profile preference/visibility columns, availability language columns, and check constraint; down reverses cleanly', async () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'migrations/1765700000000_audio-preferences-and-availability-languages.ts',
    );
    const migration = (await import(migrationPath)) as {
      up: (pgm: unknown) => void;
      down: (pgm: unknown) => void;
    };
    const calls: string[] = [];
    const pgm = {
      func: (sql: string) => sql,
      addColumns: vi.fn((table: string, cols: Record<string, unknown>) => {
        calls.push(`addColumns:${table}:${Object.keys(cols).join(',')}`);
      }),
      addConstraint: vi.fn((table: string, name: string) => {
        calls.push(`addConstraint:${table}:${name}`);
      }),
      dropConstraint: vi.fn((table: string, name: string) => {
        calls.push(`dropConstraint:${table}:${name}`);
      }),
      dropColumns: vi.fn((table: string, cols: string[]) => {
        calls.push(`dropColumns:${table}:${cols.join(',')}`);
      }),
    };
    migration.up(pgm);
    migration.down(pgm);
    expect(calls).toEqual([
      'addColumns:user_profiles:audio_preference,preferred_audio_language,visibility_audio_preference,visibility_watching_progress',
      'addColumns:series_streaming_availability:dubbed_languages,subtitle_languages,subtitled_only',
      'addConstraint:series_streaming_availability:series_streaming_availability_subtitled_only_check',
      'dropConstraint:series_streaming_availability:series_streaming_availability_subtitled_only_check',
      'dropColumns:series_streaming_availability:subtitled_only,subtitle_languages,dubbed_languages',
      'dropColumns:user_profiles:visibility_watching_progress,visibility_audio_preference,preferred_audio_language,audio_preference',
    ]);
  });
});
