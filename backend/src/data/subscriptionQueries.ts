export const SUBSCRIPTION_PROJECTION = `
  s.id,
  s.streaming_service_id,
  s.status,
  TO_CHAR(s.start_date, 'YYYY-MM-DD') AS start_date,
  TO_CHAR(s.end_date, 'YYYY-MM-DD') AS end_date,
  s.renewal_period,
  s.price,
  s.currency,
  s.notes,
  s.created_at,
  s.updated_at,
  sv.name AS service_name,
  sv.website_url AS service_website_url,
  sv.logo_url AS service_logo_url,
  sv.is_active AS service_is_active
`;

const BASE_FROM_JOIN = `
  SELECT ${SUBSCRIPTION_PROJECTION}
  FROM user_streaming_subscriptions s
  INNER JOIN streaming_services sv ON sv.id = s.streaming_service_id
`;

export const LIST_USER_SUBSCRIPTIONS_SQL = `
  ${BASE_FROM_JOIN}
  WHERE s.user_id = $1
  ORDER BY
    CASE WHEN s.status = 'active' THEN 0 ELSE 1 END ASC,
    CASE WHEN s.status = 'active' THEN s.start_date END DESC,
    CASE WHEN s.status = 'inactive' THEN s.end_date END DESC,
    s.start_date DESC,
    s.created_at DESC
`;

export const FIND_SUBSCRIPTION_BY_ID_SQL = `
  ${BASE_FROM_JOIN} WHERE s.user_id = $1 AND s.id = $2 LIMIT 1
`;

export const FIND_ACTIVE_SUBSCRIPTION_SQL = `
  ${BASE_FROM_JOIN} WHERE s.user_id = $1 AND s.streaming_service_id = $2 AND s.status = 'active' LIMIT 1
`;

export const INSERT_SUBSCRIPTION_SQL = `
  WITH s AS (
    INSERT INTO user_streaming_subscriptions
      (id, user_id, streaming_service_id, status, start_date, end_date, renewal_period, price, currency, notes)
    VALUES ($1, $2, $3, $4, $5::date, $6::date, $7, $8, $9, $10)
    RETURNING *
  )
  SELECT ${SUBSCRIPTION_PROJECTION} FROM s INNER JOIN streaming_services sv ON sv.id = s.streaming_service_id
`;

export const UPDATE_SUBSCRIPTION_SQL = `
  WITH s AS (
    UPDATE user_streaming_subscriptions
    SET start_date = $1::date, end_date = $2::date, renewal_period = $3, price = $4, notes = $5, updated_at = $6
    WHERE id = $7 AND user_id = $8
    RETURNING *
  )
  SELECT ${SUBSCRIPTION_PROJECTION} FROM s INNER JOIN streaming_services sv ON sv.id = s.streaming_service_id
`;

export const INACTIVATE_SUBSCRIPTION_SQL = `
  WITH s AS (
    UPDATE user_streaming_subscriptions
    SET status = 'inactive', end_date = $1::date, updated_at = $2
    WHERE id = $3 AND user_id = $4 AND status = 'active'
    RETURNING *
  )
  SELECT ${SUBSCRIPTION_PROJECTION} FROM s INNER JOIN streaming_services sv ON sv.id = s.streaming_service_id
`;
