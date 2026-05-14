-- Source: DS8-Engagement Desktop (Eden's Browser Dashboard 2.0)
-- Page: 2 — Engagement
-- Notes:
--   * Time series daily với median engagement seconds + sessions/DAU ratio per platform (Win/Mac).
--   * Engagement_time_msec từ event_params, P50 via APPROX_QUANTILES, convert ms → sec.
--   * `winia32-bc` ĐÃ THÊM vào platform filter và Windows CASE branch.
--   * Original date range không dùng @DS_*; preserve last 30d excluding hôm nay.
--   * ⚠️ sessions_per_dau FALLBACK:
--       Original numerator `COUNT(DISTINCT session_id)` returns 0 (session_id top-level NULL).
--       Replaced với `COUNTIF(event_name='user_engagement')` per (date, platform).
--       Note: standard SQL `COUNT(*) FILTER (WHERE ...)` không support trên BigQuery,
--       phải dùng COUNTIF(cond) thay thế.
--       Output ratio = engagement_events_per_dau (over-counts vs true sessions ~10x).
--       Use cho trend, không phải absolute.

SELECT
  DATE(event_timestamp) AS date,
  CASE
    WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
    WHEN platform IN ('osxarm64-bc', 'osx-bc') THEN 'macOS'
  END AS platform,
  ROUND(APPROX_QUANTILES(
    IF(SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'engagement_time_msec') AS INT64) > 0,
       SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'engagement_time_msec') AS INT64),
       NULL),
    100 IGNORE NULLS)[OFFSET(50)] / 1000, 1) AS median_engagement_sec,
  ROUND(
    COUNTIF(event_name = 'user_engagement') * 1.0
    / NULLIF(COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')), 0),
  1) AS sessions_per_dau
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'user_engagement'
  AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
  AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY)
    AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
GROUP BY date, platform
ORDER BY date, platform
