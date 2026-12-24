export const PROFILE_SELECT_COLUMNS = `
  u.id AS user_id,
  u.username,
  u.email,
  u.is_active,
  u.created_at AS member_since,
  p.display_name,
  p.bio,
  p.avatar_color,
  p.country,
  p.audio_preference,
  p.preferred_audio_language,
  p.visibility_display_name,
  p.visibility_avatar,
  p.visibility_bio,
  p.visibility_country,
  p.visibility_member_since,
  p.visibility_stats,
  p.visibility_subscriptions,
  p.visibility_audio_preference,
  p.visibility_watching_progress,
  p.updated_at
`;

export const FIND_PROFILE_BY_USER_ID_SQL = `
  SELECT ${PROFILE_SELECT_COLUMNS}
  FROM users u
  INNER JOIN user_profiles p ON p.user_id = u.id
  WHERE u.id = $1
  LIMIT 1
`;

export const FIND_PROFILE_BY_LOWER_USERNAME_SQL = `
  SELECT ${PROFILE_SELECT_COLUMNS}
  FROM users u
  INNER JOIN user_profiles p ON p.user_id = u.id
  WHERE LOWER(u.username) = $1
  LIMIT 1
`;

export const UPDATE_PROFILE_SQL = `
  UPDATE user_profiles
  SET display_name = $1,
      bio = $2,
      avatar_color = $3,
      country = $4,
      audio_preference = $5,
      preferred_audio_language = $6,
      visibility_display_name = $7,
      visibility_avatar = $8,
      visibility_bio = $9,
      visibility_country = $10,
      visibility_member_since = $11,
      visibility_stats = $12,
      visibility_subscriptions = $13,
      visibility_audio_preference = $14,
      visibility_watching_progress = $15,
      updated_at = $16
  WHERE user_id = $17
`;

export const GET_WATCHING_STATS_SQL = `
  SELECT
    COUNT(*)::int AS total_series,
    COUNT(*) FILTER (WHERE status = 'want_to_watch')::int AS want_to_watch,
    COUNT(*) FILTER (WHERE status = 'watching')::int AS watching,
    COUNT(*) FILTER (WHERE status = 'watched')::int AS watched,
    COALESCE((SELECT COUNT(*)::int FROM watched_episodes WHERE user_id = $1), 0) AS watched_episodes
  FROM watchlist_items
  WHERE user_id = $1
`;

export const LIST_ACTIVE_PROFILE_SUBSCRIPTIONS_SQL = `
  SELECT
    s.id,
    ss.id AS service_id,
    ss.name AS service_name,
    ss.website_url AS service_website_url,
    ss.logo_url AS service_logo_url,
    ss.is_active AS service_is_active
  FROM user_streaming_subscriptions s
  INNER JOIN streaming_services ss ON ss.id = s.streaming_service_id
  WHERE s.user_id = $1 AND s.status = 'active'
  ORDER BY LOWER(ss.name) ASC, s.created_at ASC
`;
