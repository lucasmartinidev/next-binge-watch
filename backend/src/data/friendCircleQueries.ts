export const SELECT_CIRCLES_BY_OWNER = `
  SELECT id, user_id, name, color, description, created_at, updated_at
  FROM friend_circles
  WHERE user_id = $1
  ORDER BY LOWER(name) ASC, created_at ASC
`;

export const SELECT_CIRCLE_BY_ID_AND_OWNER = `
  SELECT id, user_id, name, color, description, created_at, updated_at
  FROM friend_circles
  WHERE id = $1 AND user_id = $2
  LIMIT 1
`;

export const SELECT_MEMBERS_BY_CIRCLE_IDS = `
  SELECT fcm.circle_id, u.id AS user_id, u.username, up.display_name, up.avatar_color,
    up.visibility_display_name, up.visibility_avatar
  FROM friend_circle_members fcm
  JOIN users u ON u.id = fcm.friend_user_id
  LEFT JOIN user_profiles up ON up.user_id = u.id
  WHERE fcm.circle_id = ANY($1::uuid[]) AND u.is_active = TRUE
  ORDER BY LOWER(u.username) ASC
`;

export const DELETE_MUTUAL_CIRCLE_MEMBERSHIPS = `
  DELETE FROM friend_circle_members fcm
  USING friend_circles fc
  WHERE fcm.circle_id = fc.id
    AND ((fc.user_id = $1 AND fcm.friend_user_id = $2) OR (fc.user_id = $2 AND fcm.friend_user_id = $1))
`;
