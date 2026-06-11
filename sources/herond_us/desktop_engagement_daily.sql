-- Source: DS8-Engagement Desktop (Eden's Browser Dashboard 2.0)
-- Page: 2 — Engagement
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- Backup of old version: _backup/scorecards_user_id_20260514_083855/desktop_engagement_daily.sql.bak
--
-- Identity rule (denominator):
--   - user_id if present (logged-in account, including wallet),
--   - else device_id from engagement event (anonymous browser user).
--   → Includes users NOT yet logged in who still engage with the browser.
--
-- WHERE keeps event_name='user_engagement' + browser platforms because
-- engagement_time_msec is a browser-specific signal (wallet events do not have it).
--
-- Notes:
--   * Daily time series with median engagement seconds + sessions/DAU ratio per platform (Win/Mac).
--   * Engagement_time_msec from event_params, P50 via APPROX_QUANTILES, convert ms → sec.
--   * `winia32-bc` ADDED to the platform filter and Windows CASE branch.
--   * Date range: 200 days, exclude the currently running day.
--   * ⚠️ sessions_per_dau FALLBACK: session_id top-level NULL,
--     use COUNTIF(event_name='user_engagement') as a proxy (over-counts vs true sessions ~10x).
-- ===========================================================================

SELECT
  DATE(event_timestamp) AS date,
  CASE
    WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
    WHEN platform IN ('osxarm64-bc', 'osx-bc')   THEN 'macOS'
  END AS platform,
  ROUND(APPROX_QUANTILES(
    IF(SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'engagement_time_msec') AS INT64) > 0,
       SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'engagement_time_msec') AS INT64),
       NULL),
    100 IGNORE NULLS)[OFFSET(50)] / 1000, 1) AS median_engagement_sec,
  ROUND(
    COUNTIF(event_name = 'user_engagement') * 1.0
    / NULLIF(COUNT(DISTINCT
        CASE
          WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
          ELSE (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
        END
      ), 0),
  1) AS sessions_per_dau
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'user_engagement'
  AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
  AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY)
    AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
GROUP BY date, platform
ORDER BY date, platform
