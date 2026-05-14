-- Desktop MAU (Windows + macOS) tháng gần nhất đầy đủ (exclude tháng hiện tại)
-- Single-row output: { value }
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- Backup version cũ: _backup/scorecards_user_id_20260514_083855/desktop_mau_latest.sql.bak
-- Identity rule giống desktop_scorecards_wow.sql:
--   - user_id nếu có (logged-in account, bao gồm wallet),
--   - else device_id từ engagement event (anonymous browser user).
-- ===========================================================================

WITH monthly AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
    COUNT(DISTINCT
      CASE
        WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
        WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
      END
    ) AS mau
  FROM `herond-browser-prod.analytics.events`
  WHERE ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows',
                     'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
  GROUP BY 1
)
SELECT mau AS value
FROM monthly
WHERE month < DATE_TRUNC(CURRENT_DATE(), MONTH)
ORDER BY month DESC
LIMIT 1
