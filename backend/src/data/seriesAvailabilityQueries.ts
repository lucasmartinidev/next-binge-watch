function buildProjection(viewerExpr: string): string {
  return `
    sa.id,
    sa.series_id,
    sa.streaming_service_id,
    sa.country_code,
    TO_CHAR(sa.available_from, 'YYYY-MM-DD') AS available_from,
    TO_CHAR(sa.available_to, 'YYYY-MM-DD') AS available_to,
    sa.dubbed_languages,
    sa.subtitle_languages,
    sa.subtitled_only,
    sa.created_by_user_id,
    sa.created_at,
    sa.updated_at,
    u.username AS created_by_username,
    sv.name AS service_name,
    sv.website_url AS service_website_url,
    sv.logo_url AS service_logo_url,
    sv.is_active AS service_is_active,
    CASE WHEN ${viewerExpr} IS NULL THEN FALSE ELSE EXISTS (
      SELECT 1 FROM user_streaming_subscriptions sub
      WHERE sub.user_id = ${viewerExpr} AND sub.streaming_service_id = sa.streaming_service_id AND sub.status = 'active'
    ) END AS is_subscribed
  `;
}

function buildSelect(viewerExpr: string): string {
  return `
    SELECT ${buildProjection(viewerExpr)}
    FROM series_streaming_availability sa
    INNER JOIN streaming_services sv ON sv.id = sa.streaming_service_id
    LEFT JOIN users u ON u.id = sa.created_by_user_id
  `;
}

export const LIST_AVAILABILITY_BY_SERIES_SQL = `
  ${buildSelect('$2::uuid')}
  WHERE sa.series_id = $1
`;

export const LIST_AVAILABILITY_BY_SERIES_COUNTRY_SQL = `
  ${buildSelect('$2::uuid')}
  WHERE sa.series_id = $1 AND sa.country_code = $3
`;

export const FIND_AVAILABILITY_BY_ID_SQL = `
  ${buildSelect('$2::uuid')}
  WHERE sa.series_id = $1 AND sa.id = $3
  LIMIT 1
`;

export const INSERT_AVAILABILITY_SQL = `
  WITH sa AS (
    INSERT INTO series_streaming_availability
      (id, series_id, streaming_service_id, country_code, available_from, available_to, dubbed_languages, subtitle_languages, subtitled_only, created_by_user_id, updated_by_user_id)
    VALUES ($1, $2, $3, $4, $5::date, $6::date, $8::text[], $9::text[], $10::boolean, $7, $7)
    RETURNING *
  )
  SELECT ${buildProjection('sa.created_by_user_id')}
  FROM sa
  INNER JOIN streaming_services sv ON sv.id = sa.streaming_service_id
  LEFT JOIN users u ON u.id = sa.created_by_user_id
`;

export const UPDATE_AVAILABILITY_SQL = `
  WITH sa AS (
    UPDATE series_streaming_availability
    SET streaming_service_id = $1, country_code = $2, available_from = $3::date, available_to = $4::date, dubbed_languages = $9::text[], subtitle_languages = $10::text[], subtitled_only = $11::boolean, updated_at = $5, updated_by_user_id = $6
    WHERE id = $7 AND series_id = $8
    RETURNING *
  )
  SELECT ${buildProjection('$6::uuid')}
  FROM sa
  INNER JOIN streaming_services sv ON sv.id = sa.streaming_service_id
  LEFT JOIN users u ON u.id = sa.created_by_user_id
`;
