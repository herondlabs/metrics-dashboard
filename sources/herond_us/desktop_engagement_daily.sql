-- Source: DS8-Engagement Desktop (Eden's Browser Dashboard 2.0)
-- Page: 2 — Engagement
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- Backup version cũ: _backup/scorecards_user_id_20260514_083855/desktop_engagement_daily.sql.bak
--
-- Identity rule (denominator):
--   - user_id nếu có (logged-in account, bao gồm wallet),
--   - else device_id từ engagement event (anonymous browser user).
--   → Bao gồm cả users CHƯA login mà vẫn engage browser.
--
-- WHERE giữ event_name='user_engagement' + browser platforms vì
-- engagement_time_msec là signal browser-specific (wallet events không có).
--
-- Notes:
--   * Time series daily với median engagement seconds + sessions/DAU ratio per platform (Win/Mac).
--   * Engagement_time_msec từ event_params, P50 via APPROX_QUANTILES, convert ms → sec.
--   * `winia32-bc` ĐÃ THÊM vào platform filter và Windows CASE branch.
--   * Date range: 200 ngày, exclude ngày đang chạy.
--   * ⚠️ sessions_per_dau FALLBACK: session_id top-level NULL,
--     dùng COUNTIF(event_name='user_engagement') như proxy (over-counts vs true sessions ~10x).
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
