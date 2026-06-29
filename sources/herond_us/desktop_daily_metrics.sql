-- Source: DS-C2 — Desktop Daily Metrics (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- Backup of old version: _backup/scorecards_user_id_20260514_083855/desktop_daily_metrics.sql.bak
--
-- Identity rule (same as desktop_scorecards_wow.sql):
--   - user_id if present (logged-in, including wallet),
--   - else device_id from engagement event (anonymous browser user).
--
-- Notes (kept from old version):
--   * `winia32-bc` ADDED to the Windows branch; wallet variants ('Windows', 'macOS', 'Mac OS X') added.
--   * sessions_*/new_users_*: still use event_name='user_engagement' + browser platforms because:
--       - sessions is a proxy for browser engagement events
--       - the is_new_user param only exists on browser events
--   * ⚠️ session_id FALLBACK: session_id is NULL at top level,
--     use COUNTIF(event_name='user_engagement' AND platform IN ...) as a proxy.
--   * Date range: 200 days, exclude the currently running day so metrics are complete.
-- ===========================================================================

SELECT
  DATE(event_timestamp) AS date,
  COUNT(DISTINCT CASE
    WHEN platform IN ('winx64-bc', 'winia32-bc', 'Windows') THEN
      CASE
        WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
        WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
      END
  END) AS dau_windows,
  COUNT(DISTINCT CASE
    WHEN platform IN ('osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X') THEN
      CASE
        WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
        WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
      END
  END) AS dau_macos,
  COUNTIF(event_name = 'user_engagement' AND platform IN ('winx64-bc', 'winia32-bc')) AS sessions_windows,
  COUNTIF(event_name = 'user_engagement' AND platform IN ('osxarm64-bc', 'osx-bc')) AS sessions_macos,
  COUNT(DISTINCT CASE
    WHEN (SELECT value FROM UNNEST(parameters) WHERE key = 'is_new_user') = 'true'
     AND platform IN ('winx64-bc', 'winia32-bc') THEN
      COALESCE(NULLIF(user_id, ''), (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id'))
  END) AS new_users_windows,
  COUNT(DISTINCT CASE
    WHEN (SELECT value FROM UNNEST(parameters) WHERE key = 'is_new_user') = 'true'
     AND platform IN ('osxarm64-bc', 'osx-bc') THEN
      COALESCE(NULLIF(user_id, ''), (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id'))
  END) AS new_users_macos
FROM `herond-browser-prod.analytics.events`
WHERE ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
  AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY)
    AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
GROUP BY 1
ORDER BY 1
