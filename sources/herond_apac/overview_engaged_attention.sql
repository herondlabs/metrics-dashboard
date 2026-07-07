-- Weekly Engaged Attention (mobile proxy for the company north-star) — total
-- engaged browsing minutes per ISO week from GA4 `engagement_time_msec`.
-- It is simultaneously the product (browsing) and the thing sold (ad attention).
-- Last ~13 complete weeks; current partial week excluded.

WITH base AS (
  SELECT
    DATE_TRUNC(PARSE_DATE('%Y%m%d', _TABLE_SUFFIX), WEEK(MONDAY)) AS week_start,
    SAFE_CAST((SELECT ep.value.int_value FROM UNNEST(event_params) ep WHERE ep.key = 'engagement_time_msec') AS INT64) AS msec
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 13 WEEK))
    AND _TABLE_SUFFIX <  FORMAT_DATE('%Y%m%d', DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)))
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
)
SELECT
  week_start,
  ROUND(SUM(msec) / 60000.0) AS engaged_minutes
FROM base
GROUP BY 1
ORDER BY 1
