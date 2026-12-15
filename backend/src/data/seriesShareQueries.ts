export const UPSERT_SERIES_SHARES = `
  INSERT INTO series_shares (
    id, sender_user_id, recipient_user_id, series_id, series_name, series_localized_name,
    series_image_url, series_genres, series_rating, series_tvmaze_url, note
  )
  SELECT
    u.id, $2, u.recipient_user_id, $4, $5, $6, $7, $8::jsonb, $9, $10, $11
  FROM UNNEST($1::uuid[], $3::uuid[]) AS u(id, recipient_user_id)
  ON CONFLICT (sender_user_id, recipient_user_id, series_id) WHERE dismissed_at IS NULL
  DO UPDATE SET
    series_name = EXCLUDED.series_name,
    series_localized_name = EXCLUDED.series_localized_name,
    series_image_url = EXCLUDED.series_image_url,
    series_genres = EXCLUDED.series_genres,
    series_rating = EXCLUDED.series_rating,
    series_tvmaze_url = EXCLUDED.series_tvmaze_url,
    note = EXCLUDED.note,
    read_at = NULL,
    shared_at = NOW()
  RETURNING id
`;

export const SELECT_SERIES_SHARE_INBOX = `
  SELECT
    s.id, s.series_id, s.series_name, s.series_localized_name, s.series_image_url,
    s.series_genres, s.series_rating, s.series_tvmaze_url, s.note, s.read_at, s.shared_at,
    u.id AS sender_id, u.username AS sender_username,
    p.display_name AS sender_display_name, p.avatar_color AS sender_avatar_color,
    p.visibility_display_name, p.visibility_avatar,
    w.status AS viewer_status
  FROM series_shares s
  JOIN users u ON u.id = s.sender_user_id AND u.is_active = TRUE
  LEFT JOIN user_profiles p ON p.user_id = u.id
  LEFT JOIN watchlist_items w ON w.user_id = $1 AND w.series_id = s.series_id
  WHERE s.recipient_user_id = $1 AND s.dismissed_at IS NULL
  ORDER BY s.shared_at DESC
`;

export const SELECT_SERIES_SHARE_SUMMARY = `
  SELECT COUNT(*)::int AS unread_count
  FROM series_shares s
  JOIN users u ON u.id = s.sender_user_id AND u.is_active = TRUE
  WHERE s.recipient_user_id = $1 AND s.dismissed_at IS NULL AND s.read_at IS NULL
`;

export const MARK_SERIES_SHARE_READ = `
  UPDATE series_shares
  SET read_at = COALESCE(read_at, NOW())
  WHERE id = $1 AND recipient_user_id = $2 AND dismissed_at IS NULL
  RETURNING id
`;

export const MARK_ALL_SERIES_SHARES_READ = `
  UPDATE series_shares
  SET read_at = NOW()
  WHERE recipient_user_id = $1 AND dismissed_at IS NULL AND read_at IS NULL
  RETURNING id
`;

export const DISMISS_SERIES_SHARE = `
  UPDATE series_shares
  SET dismissed_at = NOW()
  WHERE id = $1 AND recipient_user_id = $2 AND dismissed_at IS NULL
  RETURNING id
`;

export const DELETE_MUTUAL_SERIES_SHARES = `
  DELETE FROM series_shares
  WHERE (sender_user_id = $1 AND recipient_user_id = $2)
     OR (sender_user_id = $2 AND recipient_user_id = $1)
`;
