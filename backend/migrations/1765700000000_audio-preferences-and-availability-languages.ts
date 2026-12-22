import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

const AUDIO_PREFERENCE_CHECK =
  "audio_preference IS NULL OR audio_preference IN ('dubbed_only', 'prefer_dubbed', 'no_preference', 'prefer_subtitled', 'subtitled_only')";
const PREFERRED_LANGUAGE_CHECK =
  "preferred_audio_language IS NULL OR preferred_audio_language IN ('pt-BR', 'en', 'es', 'ja', 'ko', 'fr', 'de', 'it', 'zh', 'pt-PT')";
const AUDIO_VISIBILITY_CHECK =
  "visibility_audio_preference IN ('private', 'friends', 'public')";
const PROGRESS_VISIBILITY_CHECK =
  "visibility_watching_progress IN ('private', 'friends', 'public')";
const SUBTITLED_ONLY_CHECK =
  'NOT subtitled_only OR cardinality(dubbed_languages) = 0';

export function up(pgm: MigrationBuilder): void {
  pgm.addColumns('user_profiles', {
    audio_preference: {
      type: 'text',
      notNull: false,
      check: AUDIO_PREFERENCE_CHECK,
    },
    preferred_audio_language: {
      type: 'text',
      notNull: false,
      check: PREFERRED_LANGUAGE_CHECK,
    },
    visibility_audio_preference: {
      type: 'text',
      notNull: true,
      default: 'friends',
      check: AUDIO_VISIBILITY_CHECK,
    },
    visibility_watching_progress: {
      type: 'text',
      notNull: true,
      default: 'friends',
      check: PROGRESS_VISIBILITY_CHECK,
    },
  });
  pgm.addColumns('series_streaming_availability', {
    dubbed_languages: {
      type: 'text[]',
      notNull: true,
      default: pgm.func("'{}'::text[]"),
    },
    subtitle_languages: {
      type: 'text[]',
      notNull: true,
      default: pgm.func("'{}'::text[]"),
    },
    subtitled_only: {
      type: 'boolean',
      notNull: true,
      default: false,
    },
  });
  pgm.addConstraint(
    'series_streaming_availability',
    'series_streaming_availability_subtitled_only_check',
    { check: SUBTITLED_ONLY_CHECK },
  );
}

export function down(pgm: MigrationBuilder): void {
  pgm.dropConstraint(
    'series_streaming_availability',
    'series_streaming_availability_subtitled_only_check',
  );
  pgm.dropColumns('series_streaming_availability', [
    'subtitled_only',
    'subtitle_languages',
    'dubbed_languages',
  ]);
  pgm.dropColumns('user_profiles', [
    'visibility_watching_progress',
    'visibility_audio_preference',
    'preferred_audio_language',
    'audio_preference',
  ]);
}
