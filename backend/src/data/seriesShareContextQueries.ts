export const SELECT_LATEST_SENT_BY_SERIES = `
  SELECT DISTINCT ON (s.recipient_user_id)
    s.id AS share_id, s.recipient_user_id AS friend_user_id, s.note, s.shared_at
  FROM series_shares s
  JOIN users u ON u.id = s.recipient_user_id AND u.is_active = TRUE
  JOIN user_friendships uf
    ON uf.user_low_id = LEAST($1::uuid, s.recipient_user_id)
   AND uf.user_high_id = GREATEST($1::uuid, s.recipient_user_id)
  WHERE s.sender_user_id = $1 AND s.series_id = $2
    AND NOT EXISTS (
      SELECT 1 FROM user_blocks ub
      WHERE (ub.blocker_id = $1 AND ub.blocked_id = s.recipient_user_id)
         OR (ub.blocker_id = s.recipient_user_id AND ub.blocked_id = $1)
    )
  ORDER BY s.recipient_user_id, s.shared_at DESC
`;

export const SELECT_RECEIVED_BY_SERIES = `
  SELECT s.id AS share_id, s.sender_user_id AS friend_user_id, s.note, s.shared_at, s.read_at
  FROM series_shares s
  JOIN users u ON u.id = s.sender_user_id AND u.is_active = TRUE
  JOIN user_friendships uf
    ON uf.user_low_id = LEAST($1::uuid, s.sender_user_id)
   AND uf.user_high_id = GREATEST($1::uuid, s.sender_user_id)
  WHERE s.recipient_user_id = $1 AND s.series_id = $2 AND s.dismissed_at IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM user_blocks ub
      WHERE (ub.blocker_id = $1 AND ub.blocked_id = s.sender_user_id)
         OR (ub.blocker_id = s.sender_user_id AND ub.blocked_id = $1)
    )
  ORDER BY s.shared_at DESC
`;

export const SELECT_FRIEND_CONTEXT_PROFILES = `
  SELECT u.id AS user_id, u.username,
    p.display_name, p.avatar_color, p.audio_preference, p.preferred_audio_language,
    COALESCE(p.visibility_display_name, 'public') AS visibility_display_name,
    COALESCE(p.visibility_avatar, 'public') AS visibility_avatar,
    COALESCE(p.visibility_bio, 'friends') AS visibility_bio,
    COALESCE(p.visibility_country, 'friends') AS visibility_country,
    COALESCE(p.visibility_member_since, 'public') AS visibility_member_since,
    COALESCE(p.visibility_stats, 'friends') AS visibility_stats,
    COALESCE(p.visibility_subscriptions, 'friends') AS visibility_subscriptions,
    COALESCE(p.visibility_audio_preference, 'friends') AS visibility_audio_preference,
    COALESCE(p.visibility_watching_progress, 'friends') AS visibility_watching_progress
  FROM users u
  LEFT JOIN user_profiles p ON p.user_id = u.id
  WHERE u.id = ANY($1::uuid[]) AND u.is_active = TRUE
`;

export const SELECT_FRIENDS_WATCHLIST_STATUS = `
  SELECT user_id, status
  FROM watchlist_items
  WHERE user_id = ANY($1::uuid[]) AND series_id = $2
`;

export const SELECT_FRIENDS_WATCHED_EPISODES = `
  SELECT user_id, episode_id
  FROM watched_episodes
  WHERE user_id = ANY($1::uuid[]) AND series_id = $2
`;

export const SELECT_FRIENDS_VISIBLE_CUSTOM_LISTS = `
  SELECT cls.user_id, ul.name
  FROM custom_list_series cls
  JOIN user_lists ul ON ul.id = cls.list_id AND ul.user_id = cls.user_id
  WHERE cls.user_id = ANY($1::uuid[]) AND cls.series_id = $2
    AND ul.is_system = FALSE AND ul.entity_type = 'series'
    AND (
      ul.visibility IN ('public', 'friends')
      OR (ul.visibility = 'selected' AND EXISTS (
        SELECT 1 FROM list_shares ls WHERE ls.list_id = ul.id AND ls.shared_with_user_id = $3
      ))
    )
  ORDER BY LOWER(ul.name) ASC
`;

export const SELECT_FRIENDS_ACTIVE_SUBSCRIPTIONS = `
  SELECT s.user_id, ss.id AS streaming_service_id, ss.name, ss.logo_url
  FROM user_streaming_subscriptions s
  JOIN streaming_services ss ON ss.id = s.streaming_service_id
  WHERE s.user_id = ANY($1::uuid[]) AND s.status = 'active'
  ORDER BY LOWER(ss.name) ASC
`;
