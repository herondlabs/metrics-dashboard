-- Desktop MAU 6 tháng theo platform (Windows, macOS)
-- Aggregate-only, threshold suppression cho cohorts < 10
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- Backup version cũ: _backup/scorecards_user_id_20260514_083855/desktop_mau_monthly.sql.bak
-- Identity rule giống desktop_scorecards_wow.sql.
-- ===========================================================================

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  CASE
    WHEN platform IN ('winx64-bc', 'winia32-bc', 'Windows')          THEN 'Windows'
    WHEN platform IN ('osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')  THEN 'macOS'
  END AS platform,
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
  AND DATE(event_timestamp) < CURRENT_DATE()
GROUP BY 1, 2
HAVING mau >= 10
  AND month < DATE_TRUNC(CURRENT_DATE(), MONTH)
ORDER BY 1, 2
