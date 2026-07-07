-- Mobile monthly engaged minutes (last 12 complete months), GA4 engagement_time_msec.
WITH base AS (
  SELECT DATE_TRUNC(PARSE_DATE('%Y%m%d', _TABLE_SUFFIX), MONTH) AS month,
    SAFE_CAST((SELECT ep.value.int_value FROM UNNEST(event_params) ep WHERE ep.key = 'engagement_time_msec') AS INT64) AS msec
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 12 MONTH))
    AND _TABLE_SUFFIX <  FORMAT_DATE('%Y%m%d', DATE_TRUNC(CURRENT_DATE(), MONTH))
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
)
SELECT month, ROUND(SUM(msec) / 60000.0) AS engaged_minutes
FROM base GROUP BY 1 ORDER BY 1
