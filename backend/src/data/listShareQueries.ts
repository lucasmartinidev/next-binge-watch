export const SELECT_OWNER_LIST = `
  SELECT ul.id, ul.user_id, ul.is_system, ul.system_key, ul.entity_type, ul.name, ul.description,
    ul.icon, ul.color, ul.tags, ul.visibility, ul.updated_at
  FROM user_lists ul
  WHERE ul.user_id = $1 AND (ul.id = $2 OR ul.system_key = $2)
  LIMIT 1
`;

export const SELECT_SHARE_RECIPIENTS = `
  SELECT u.id AS user_id, u.username, up.display_name, up.avatar_color,
    up.visibility_display_name, up.visibility_avatar
  FROM list_shares ls
  JOIN users u ON u.id = ls.shared_with_user_id
  LEFT JOIN user_profiles up ON up.user_id = u.id
  WHERE ls.list_id = $1 AND u.is_active = TRUE
  ORDER BY LOWER(u.username) ASC
`;

export const SELECT_PROFILE_VISIBLE_LISTS = `
  SELECT ul.*,
    CASE
      WHEN ul.is_system THEN (SELECT COUNT(*)::int FROM watchlist_items wi WHERE wi.user_id = ul.user_id AND wi.status = ul.system_key)
      WHEN ul.entity_type = 'series' THEN (SELECT COUNT(*)::int FROM custom_list_series cls WHERE cls.user_id = ul.user_id AND cls.list_id = ul.id)
      ELSE (SELECT COUNT(*)::int FROM custom_list_people clp WHERE clp.user_id = ul.user_id AND clp.list_id = ul.id)
    END AS item_count,
    (SELECT COUNT(*)::int FROM list_shares ls JOIN users u ON u.id = ls.shared_with_user_id WHERE ls.list_id = ul.id AND u.is_active = TRUE) AS shared_with_count
  FROM user_lists ul
  WHERE ul.user_id = $1
    AND (
      $2 = TRUE
      OR ul.visibility = 'public'
      OR ($3 = TRUE AND ul.visibility = 'friends')
      OR (ul.visibility = 'selected' AND EXISTS (SELECT 1 FROM list_shares ls WHERE ls.list_id = ul.id AND ls.shared_with_user_id = $4))
    )
  ORDER BY ul.is_system DESC, ul.created_at ASC, ul.name ASC
`;

export const SELECT_SHARED_WITH_ME_LISTS = `
  SELECT ul.id AS list_id, ul.is_system, ul.system_key, ul.entity_type, ul.name, ul.description,
    ul.icon, ul.color, ls.shared_at, u.id AS owner_id, u.username AS owner_username,
    up.display_name AS owner_display_name, up.avatar_color AS owner_avatar_color,
    up.visibility_display_name, up.visibility_avatar,
    CASE
      WHEN ul.is_system THEN (SELECT COUNT(*)::int FROM watchlist_items wi WHERE wi.user_id = ul.user_id AND wi.status = ul.system_key)
      WHEN ul.entity_type = 'series' THEN (SELECT COUNT(*)::int FROM custom_list_series cls WHERE cls.user_id = ul.user_id AND cls.list_id = ul.id)
      ELSE (SELECT COUNT(*)::int FROM custom_list_people clp WHERE clp.user_id = ul.user_id AND clp.list_id = ul.id)
    END AS item_count
  FROM list_shares ls
  JOIN user_lists ul ON ul.id = ls.list_id
  JOIN users u ON u.id = ul.user_id
  LEFT JOIN user_profiles up ON up.user_id = u.id
  JOIN user_friendships uf ON uf.user_low_id = LEAST($1::uuid, ul.user_id) AND uf.user_high_id = GREATEST($1::uuid, ul.user_id)
  WHERE ls.shared_with_user_id = $1 AND ul.visibility = 'selected' AND u.is_active = TRUE
  ORDER BY ls.shared_at DESC
`;

export const SELECT_SHARED_PRIMARY_SERIES = `
  SELECT wi.series_id, wi.name, NULL::text AS localized_name, wi.image_url, wi.genres, wi.rating, wi.tvmaze_url,
    wi.status AS owner_status,
    (SELECT COUNT(*)::int FROM watched_episodes we WHERE we.user_id = $1 AND we.series_id = wi.series_id) AS owner_watched_episodes,
    vwi.status AS viewer_status
  FROM watchlist_items wi
  LEFT JOIN watchlist_items vwi ON vwi.user_id = $3 AND vwi.series_id = wi.series_id
  WHERE wi.user_id = $1 AND wi.status = $2
  ORDER BY wi.updated_at DESC
`;

export const SELECT_SHARED_CUSTOM_SERIES = `
  SELECT wi.series_id, wi.name, NULL::text AS localized_name, wi.image_url, wi.genres, wi.rating, wi.tvmaze_url,
    wi.status AS owner_status,
    (SELECT COUNT(*)::int FROM watched_episodes we WHERE we.user_id = $1 AND we.series_id = wi.series_id) AS owner_watched_episodes,
    vwi.status AS viewer_status
  FROM custom_list_series cls
  JOIN watchlist_items wi ON wi.user_id = cls.user_id AND wi.series_id = cls.series_id
  LEFT JOIN watchlist_items vwi ON vwi.user_id = $3 AND vwi.series_id = wi.series_id
  WHERE cls.user_id = $1 AND cls.list_id = $2
  ORDER BY cls.added_at DESC
`;

export const SELECT_SHARED_CUSTOM_PEOPLE = `
  SELECT clp.person_id, clp.name, clp.image_url, clp.country, clp.tvmaze_url,
    EXISTS (SELECT 1 FROM custom_list_people vclp WHERE vclp.user_id = $3 AND vclp.person_id = clp.person_id) AS viewer_in_custom_lists
  FROM custom_list_people clp
  WHERE clp.user_id = $1 AND clp.list_id = $2
  ORDER BY clp.added_at DESC
`;

export const DELETE_MUTUAL_LIST_SHARES = `
  DELETE FROM list_shares ls
  USING user_lists ul
  WHERE ls.list_id = ul.id
    AND ((ul.user_id = $1 AND ls.shared_with_user_id = $2) OR (ul.user_id = $2 AND ls.shared_with_user_id = $1))
`;
