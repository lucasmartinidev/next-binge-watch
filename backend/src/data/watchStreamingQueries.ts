export const WATCH_STREAMING_PROJECTION = `
  ws.id,
  ws.series_id,
  ws.streaming_service_id,
  ws.watch_status,
  TO_CHAR(ws.started_at, 'YYYY-MM-DD') AS started_at,
  TO_CHAR(ws.finished_at, 'YYYY-MM-DD') AS finished_at,
  ws.created_at,
  ws.updated_at,
  sv.name AS service_name,
  sv.website_url AS service_website_url,
  sv.logo_url AS service_logo_url,
  sv.is_active AS service_is_active,
  EXISTS (
    SELECT 1 FROM user_streaming_subscriptions sub
    WHERE sub.user_id = ws.user_id AND sub.streaming_service_id = ws.streaming_service_id AND sub.status = 'active'
  ) AS is_subscribed
`;

const BASE_FROM_JOIN = `
  SELECT ${WATCH_STREAMING_PROJECTION}
  FROM user_series_watch_streamings ws
  INNER JOIN streaming_services sv ON sv.id = ws.streaming_service_id
`;

const WATCH_STREAMING_ORDER = `
  ORDER BY
    CASE ws.watch_status WHEN 'watching' THEN 0 WHEN 'want_to_watch' THEN 1 ELSE 2 END ASC,
    COALESCE(ws.finished_at, ws.started_at) DESC NULLS LAST,
    ws.created_at DESC
`;

export const LIST_WATCH_STREAMINGS_SQL = `
  ${BASE_FROM_JOIN} WHERE ws.user_id = $1 AND ws.series_id = $2 ${WATCH_STREAMING_ORDER}
`;

export const BATCH_LIST_WATCH_STREAMINGS_SQL = `
  ${BASE_FROM_JOIN} WHERE ws.user_id = $1 AND ws.series_id = ANY($2::int[]) ${WATCH_STREAMING_ORDER}
`;

export const FIND_WATCH_STREAMING_SQL = `
  ${BASE_FROM_JOIN} WHERE ws.user_id = $1 AND ws.series_id = $2 AND ws.id = $3 LIMIT 1
`;

export const INSERT_WATCH_STREAMING_SQL = `
  WITH ws AS (
    INSERT INTO user_series_watch_streamings
      (id, user_id, series_id, streaming_service_id, watch_status, started_at, finished_at)
    VALUES ($1, $2, $3, $4, $5, $6::date, $7::date)
    RETURNING *
  )
  SELECT ${WATCH_STREAMING_PROJECTION} FROM ws INNER JOIN streaming_services sv ON sv.id = ws.streaming_service_id
`;

export const UPDATE_WATCH_STREAMING_SQL = `
  WITH ws AS (
    UPDATE user_series_watch_streamings
    SET streaming_service_id = $1, watch_status = $2, started_at = $3::date, finished_at = $4::date, updated_at = $5
    WHERE id = $6 AND user_id = $7 AND series_id = $8
    RETURNING *
  )
  SELECT ${WATCH_STREAMING_PROJECTION} FROM ws INNER JOIN streaming_services sv ON sv.id = ws.streaming_service_id
`;
