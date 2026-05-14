-- Source: DS-C2 — Desktop Daily Metrics (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- Backup version cũ: _backup/scorecards_user_id_20260514_083855/desktop_daily_metrics.sql.bak
--
-- Identity rule (giống desktop_scorecards_wow.sql):
--   - user_id nếu có (logged-in, bao gồm wallet),
--   - else device_id từ engagement event (anonymous browser user).
--
-- Notes (giữ từ version cũ):
--   * `winia32-bc` ĐÃ THÊM vào Windows branch; wallet variants ('Windows', 'macOS', 'Mac OS X') thêm.
--   * sessions_*/new_users_*: vẫn dùng event_name='user_engagement' + browser platforms vì:
--       - sessions là proxy của browser engagement events
--       - is_new_user param chỉ tồn tại trên browser events
--   * ⚠️ session_id FALLBACK: session_id top-level NULL,
--     dùng COUNTIF(event_name='user_engagement' AND platform IN ...) như proxy.
--   * Date range: 200 ngày, exclude ngày đang chạy để metrics toàn vẹn.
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
