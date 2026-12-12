export const SELECT_FRIENDSHIP_SUMMARY = `
  SELECT
    (SELECT COUNT(*)::int FROM friend_requests fr
      JOIN users u ON u.id = fr.sender_id
      WHERE fr.recipient_id = $1 AND u.is_active = TRUE) AS pending_incoming_count,
    (SELECT COUNT(*)::int FROM user_friendships uf
      JOIN users u ON u.id = CASE WHEN uf.user_low_id = $1 THEN uf.user_high_id ELSE uf.user_low_id END
      WHERE (uf.user_low_id = $1 OR uf.user_high_id = $1) AND u.is_active = TRUE) AS friends_count
`;

export const SELECT_LOOKUP_BY_USERNAME = `
  SELECT u.id AS user_id, u.username, u.is_active, up.display_name, up.avatar_color,
    up.visibility_display_name, up.visibility_avatar
  FROM users u
  LEFT JOIN user_profiles up ON up.user_id = u.id
  WHERE LOWER(u.username) = $1
  LIMIT 1
`;

export const SELECT_LOOKUP_BY_ID = `
  SELECT u.id AS user_id, u.username, u.is_active, up.display_name, up.avatar_color,
    up.visibility_display_name, up.visibility_avatar
  FROM users u
  LEFT JOIN user_profiles up ON up.user_id = u.id
  WHERE u.id = $1
  LIMIT 1
`;

export const SELECT_RELATIONSHIP_STATE = `
  SELECT
    (SELECT created_at FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2) AS blocked_by_me_at,
    (SELECT 1 FROM user_blocks WHERE blocker_id = $2 AND blocked_id = $1) AS blocked_by_target,
    (SELECT created_at FROM user_friendships
      WHERE user_low_id = LEAST($1::uuid, $2::uuid) AND user_high_id = GREATEST($1::uuid, $2::uuid)) AS friends_since,
    fr.id AS request_id,
    fr.sender_id AS request_sender_id,
    fr.message AS request_message,
    fr.created_at AS request_created_at
  FROM (SELECT 1) AS dummy
  LEFT JOIN friend_requests fr
    ON (fr.sender_id = $1 AND fr.recipient_id = $2) OR (fr.sender_id = $2 AND fr.recipient_id = $1)
`;

export const SELECT_FRIENDS = `
  SELECT u.id AS user_id, u.username, up.display_name, up.avatar_color,
    up.visibility_display_name, up.visibility_avatar, uf.created_at AS friends_since
  FROM user_friendships uf
  JOIN users u ON u.id = CASE WHEN uf.user_low_id = $1 THEN uf.user_high_id ELSE uf.user_low_id END
  LEFT JOIN user_profiles up ON up.user_id = u.id
  WHERE (uf.user_low_id = $1 OR uf.user_high_id = $1) AND u.is_active = TRUE
  ORDER BY LOWER(COALESCE(NULLIF(CASE
    WHEN COALESCE(up.visibility_display_name, 'public') IN ('public', 'friends') THEN up.display_name
    ELSE NULL END, ''), u.username)) ASC, LOWER(u.username) ASC
`;

export const SELECT_INCOMING_REQUESTS = `
  SELECT fr.id, 'incoming'::text AS direction, fr.message, fr.created_at,
    u.id AS user_id, u.username, up.display_name, up.avatar_color,
    up.visibility_display_name, up.visibility_avatar
  FROM friend_requests fr
  JOIN users u ON u.id = fr.sender_id
  LEFT JOIN user_profiles up ON up.user_id = u.id
  WHERE fr.recipient_id = $1 AND u.is_active = TRUE
  ORDER BY fr.created_at DESC
`;

export const SELECT_SENT_REQUESTS = `
  SELECT fr.id, 'sent'::text AS direction, fr.message, fr.created_at,
    u.id AS user_id, u.username, up.display_name, up.avatar_color,
    up.visibility_display_name, up.visibility_avatar
  FROM friend_requests fr
  JOIN users u ON u.id = fr.recipient_id
  LEFT JOIN user_profiles up ON up.user_id = u.id
  WHERE fr.sender_id = $1 AND u.is_active = TRUE
  ORDER BY fr.created_at DESC
`;

export const SELECT_BLOCKED_USERS = `
  SELECT u.id AS user_id, u.username, ub.created_at AS blocked_at
  FROM user_blocks ub
  JOIN users u ON u.id = ub.blocked_id
  WHERE ub.blocker_id = $1
  ORDER BY ub.created_at DESC
`;
