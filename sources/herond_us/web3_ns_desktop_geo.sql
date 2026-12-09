-- Source: desktop browser country mix, last 30 days — from user_engagement (the only
-- custom-telemetry event carrying a `country` param, ISO-2 codes). Identity mirrors
-- desktop MAU: user_id when present, else device_id. Used on /north-star to ALLOCATE
-- the desktop share of Confirmed users across countries (estimate — domain_view itself
-- carries no geography; see the conditions panel).
WITH ue AS (
  SELECT
    COALESCE(NULLIF(user_id, ''), (SELECT value FROM UNNEST(parameters) WHERE key='device_id')) AS uid,
    (SELECT value FROM UNNEST(parameters) WHERE key='country') AS country
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name='user_engagement'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND (SELECT value FROM UNNEST(parameters) WHERE key='country') IS NOT NULL
    AND (SELECT value FROM UNNEST(parameters) WHERE key='country') != ''
),
per_user AS (
  SELECT uid, APPROX_TOP_COUNT(country, 1)[OFFSET(0)].value AS country
  FROM ue WHERE uid IS NOT NULL AND uid != ''
  GROUP BY uid
)
SELECT country, COUNT(*) AS users,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS pct_share
FROM per_user
GROUP BY country
HAVING COUNT(*) >= 3
ORDER BY users DESC
LIMIT 25
