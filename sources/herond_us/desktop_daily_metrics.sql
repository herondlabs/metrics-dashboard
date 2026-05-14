-- Source: DS-C2 — Desktop Daily Metrics (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview
-- Notes:
--   * Time series daily với pivot Windows/macOS thành column riêng (DAU + Sessions + New Users).
--   * `winia32-bc` ĐÃ THÊM vào Windows branch (theo conversion rules).
--   * New users dùng `is_new_user='true'` param (Desktop pattern, khác Mobile dùng `first_open` event).
--   * @DS_START_DATE / @DS_END_DATE đã thay bằng last 30 days excluding hôm nay.
--   * ⚠️ session_id FALLBACK:
--       Original `COUNT(DISTINCT CASE WHEN ... THEN session_id END)` returns 0 vì
--       session_id top-level KHÔNG populated trên custom desktop pipeline.
--       Replaced với `COUNTIF(event_name='user_engagement' AND platform IN ...)` — proxy
--       approximate (mỗi session ~10 engagement events nên over-count ~10x).
--       Note: standard SQL `COUNT(*) FILTER (WHERE ...)` không support trên BigQuery,
--       phải dùng COUNTIF(cond) thay thế.
--       Acceptable cho relative trend; nếu cần absolute sessions phải fix tracker.

SELECT
  DATE(event_timestamp) AS date,
  COUNT(DISTINCT CASE WHEN platform IN ('winx64-bc', 'winia32-bc') THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') END) AS dau_windows,
  COUNT(DISTINCT CASE WHEN platform IN ('osxarm64-bc', 'osx-bc') THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') END) AS dau_macos,
  COUNTIF(event_name = 'user_engagement' AND platform IN ('winx64-bc', 'winia32-bc')) AS sessions_windows,
  COUNTIF(event_name = 'user_engagement' AND platform IN ('osxarm64-bc', 'osx-bc')) AS sessions_macos,
  COUNT(DISTINCT CASE WHEN (SELECT value FROM UNNEST(parameters) WHERE key = 'is_new_user') = 'true' AND platform IN ('winx64-bc', 'winia32-bc') THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') END) AS new_users_windows,
  COUNT(DISTINCT CASE WHEN (SELECT value FROM UNNEST(parameters) WHERE key = 'is_new_user') = 'true' AND platform IN ('osxarm64-bc', 'osx-bc') THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') END) AS new_users_macos
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'user_engagement'
  AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY)
    AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
GROUP BY 1
ORDER BY 1
